import { FROM_ADDRESS, START_DAY, outreachLetter, selectBatch } from './letter.js'
import { deliverEmail } from './deliver.js'
import {
  acquireSendLock,
  addContact,
  addUnsubscribe,
  appendRemoved,
  clearContactSent,
  dailyCap,
  day,
  deleteContact,
  getStatus,
  importPeople,
  listContacts,
  loadAudience,
  loadBouncedDomains,
  loadSentEmails,
  loadStoppedEmails,
  markContactReplied,
  markSent,
  preClean,
  resumeSending,
  releaseSendLock,
  resubscribeContact,
  sendGapMs,
  sendHealth,
  updateContact,
  updateSendProgress,
  getSendProgress,
} from './store.js'
import { resolveMx } from 'node:dns/promises'
import { kickCron } from '@/libs/secret'
import { logInfo } from '@/libs/logger'
import { scanSites, scanSitesRun } from './site.js'
import { personalizeAll, tryOnSite } from './personalize.js'
import { verifyOn, verifyPeople } from './verify.js'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export async function previewBatch() {
  const status = await getStatus()
  const [sent, stopped] = await Promise.all([loadSentEmails(), loadStoppedEmails()])
  const blocked = new Set([...sent.map((s) => s.email), ...stopped])
  const { ShalOutreachContact } = await import('@/models/ShalOutreach')
  // Small window only — full 178k load made the dashboard crawl.
  const rows = await ShalOutreachContact.find({})
    .sort({ createdAt: 1 })
    .limit(800)
    .select({ email: 1, name: 1, site: 1, _id: 0 })
    .lean()
  const candidates = rows.filter((r) => !blocked.has(r.email))
  const used = sent.filter((s) => s.day === day()).length
  const batch = selectBatch(candidates, [], Math.max(0, status.cap - used))
  const letter = outreachLetter({ name: batch[0]?.name, email: batch[0]?.email, platform: batch[0]?.site?.platform })
  return {
    ...status,
    listMissing: status.listMissing,
    batchSize: Math.min(status.roomToday, status.remaining),
    nextEmails: batch.slice(0, 5).map((p) => p.email),
    subject: letter.subject,
    text: letter.text,
    html: letter.html,
  }
}

export async function sendSelfTest() {
  const letter = outreachLetter({ email: 'owner@examplestore.com', platform: 'shopify' })
  const data = await deliverEmail(FROM_ADDRESS, letter)
  return { to: FROM_ADDRESS, id: data?.id || null, subject: letter.subject }
}

const domainOf = (email) => email.split('@')[1]

/**
 * Drops addresses whose domain has no mail server (a big share of hard bounces) and stops them
 * for good. A DNS timeout only skips the address today.
 */
export async function mailable(people) {
  const verdict = {}
  await Promise.all(
    [...new Set(people.map((p) => domainOf(p.email)))].map((d) =>
      resolveMx(d).then(
        (mx) => (verdict[d] = mx.length ? 'ok' : 'dead'),
        (err) => (verdict[d] = ['ENOTFOUND', 'ENODATA'].includes(err.code) ? 'dead' : 'unknown')
      )
    )
  )
  // Every domain failing means DNS is broken here, not that the whole list is dead.
  if (people.length && !Object.values(verdict).includes('ok')) throw new Error('Mail-server lookup failed — nothing sent')
  for (const p of people) if (verdict[domainOf(p.email)] === 'dead') await addUnsubscribe(p.email, 'no-mail-server')
  return people.filter((p) => verdict[domainOf(p.email)] === 'ok')
}

export const sendCronBatch = () => sendTodayBatch()

/** Holds off while the list is bouncing too much, unless the button's "send anyway" forces it. */
export async function sendTodayBatch({ force = false } = {}) {
  const health = await sendHealth()
  if (health.paused && !force) {
    logInfo('ShalConnects outreach paused: bounce rate too high', health)
    return { sent: 0, attempted: 0, failures: [], paused: true, health }
  }
  if (day() < START_DAY && !force) return { sent: 0, attempted: 0, failures: [], waitingUntil: START_DAY }
  const owner = await acquireSendLock()
  const started = Date.now()
  let ok = 0
  let failures = []
  let attempted = 0
  let finalPhase = 'done'
  let verifyNote = ''
  try {
    await updateSendProgress(owner, {
      phase: 'preparing',
      total: 0,
      done: 0,
      failed: 0,
      currentEmail: '',
      lastError: '',
      etaSeconds: null,
    })

    let { people, listMissing } = await loadAudience()
    if (listMissing) throw new Error('List missing. Import CSV first.')

    const [sent, stopped, bouncedDomains] = await Promise.all([loadSentEmails(), loadStoppedEmails(), loadBouncedDomains()])
    const used = sent.filter((s) => s.day === day()).length
    const room = Math.max(0, dailyCap(health.since) - used)
    // Only contacts whose website was checked and is live; check more first if today's room isn't covered.
    const blocked = new Set([...sent.map((s) => s.email), ...stopped])
    const ready = () => people.filter((p) => p.platform && !blocked.has(p.email) && !bouncedDomains.has(domainOf(p.email)))
    if (ready().length < room * 1.5) {
      await scanSites({ deadline: Date.now() + 60_000, limit: room * 4 })
      people = (await loadAudience()).people
    }
    // Agencies first: one yes from them can mean steady overflow work.
    let fresh = ready().sort((a, b) => (b.track === 'agency') - (a.track === 'agency'))
    // With a Reoon key, only addresses it marked safe get mailed: earlier passes first, then today's free checks.
    if (verifyOn()) {
      const unchecked = fresh.filter((p) => !p.verified)
      fresh = fresh.filter((p) => p.verified === 'safe')
      // Reoon only fills in when the safe ones don't cover today.
      if (fresh.length < room * 1.5) {
        await updateSendProgress(owner, { currentEmail: 'checking emails with Reoon…' })
        const checked = await verifyPeople(unchecked)
        verifyNote = checked.note
        fresh.push(...checked.safe)
      }
    }
    // Over-select so dropping dead domains still fills the day.
    const candidates = selectBatch(fresh, [...sent.map((s) => s.email), ...stopped], Math.ceil(room * 1.5))
    const batch = (await mailable(candidates)).slice(0, room)
    attempted = batch.length
    // Each email opens with that business and one real finding about its site (plain version if a site can't be read).
    await updateSendProgress(owner, { phase: 'preparing', total: batch.length, currentEmail: 'reading their websites…' })
    const personal = await personalizeAll(batch)
    const gap = sendGapMs()
    // Rough ETA before first send (~0.9s/email + gap).
    const seedAvg = 900 + gap
    await updateSendProgress(owner, {
      phase: batch.length ? 'sending' : 'done',
      total: batch.length,
      done: 0,
      failed: 0,
      avgMs: seedAvg,
      etaSeconds: batch.length ? Math.ceil((batch.length * seedAvg) / 1000) : 0,
      finishedAt: batch.length ? null : new Date(),
    })

    for (let i = 0; i < batch.length; i += 1) {
      const person = batch[i]
      const tick = Date.now()
      try {
        await updateSendProgress(owner, {
          phase: 'sending',
          currentEmail: person.email,
          done: ok,
          failed: failures.length,
        })
        await deliverEmail(person.email, outreachLetter({ ...person, personal: personal.get(person.email) }))
        await markSent(person.email)
        ok += 1
        const elapsed = Date.now() - started
        const avgMs = Math.max(200, Math.round(elapsed / ok))
        const left = batch.length - ok
        await updateSendProgress(owner, {
          phase: 'sending',
          done: ok,
          failed: failures.length,
          avgMs,
          etaSeconds: Math.ceil((left * avgMs) / 1000),
          currentEmail: person.email,
        })
        if (gap && i < batch.length - 1) await sleep(gap)
      } catch (error) {
        finalPhase = 'error'
        failures.push({ email: person.email, error: error.message })
        await appendRemoved([{ email: person.email, reason: 'send-failed' }])
        await updateSendProgress(owner, {
          phase: 'error',
          done: ok,
          failed: failures.length,
          lastError: error.message,
          currentEmail: person.email,
          etaSeconds: 0,
          finishedAt: new Date(),
        })
        break
      }
    }

    if (finalPhase === 'done') {
      await updateSendProgress(owner, {
        phase: 'done',
        done: ok,
        failed: 0,
        etaSeconds: 0,
        currentEmail: '',
        finishedAt: new Date(),
      })
    }

    return {
      sent: ok,
      attempted,
      failures,
      durationMs: Date.now() - started,
      progress: await getSendProgress(),
      status: await getStatus(),
    }
  } catch (error) {
    finalPhase = 'error'
    await updateSendProgress(owner, {
      phase: 'error',
      lastError: error.message || 'Send failed',
      finishedAt: new Date(),
      etaSeconds: 0,
    }).catch(() => null)
    throw error
  } finally {
    await releaseSendLock(owner, {
      phase: finalPhase,
      done: ok,
      failed: failures.length,
      total: attempted,
      finishedAt: new Date(),
      etaSeconds: 0,
      currentEmail: '',
      lastError: failures[0]?.error || (attempted ? '' : verifyNote),
    }).catch(() => null)
  }
}

export async function importCsv(csv, { confirmedOptIn, mode = 'merge' } = {}) {
  if (!confirmedOptIn) throw new Error('Tick the confirmation before importing.')
  if (!String(csv || '').trim()) throw new Error('Paste emails or choose a CSV file.')
  const importMode = ['replace', 'agency'].includes(mode) ? mode : 'merge'
  const result = await importPeople(csv, { mode: importMode })
  return {
    total: result.peopleCount,
    upserted: result.upserted,
    mode: importMode,
    invalidCount: result.invalidCount,
    duplicateCount: result.duplicateCount,
    status: await getStatus(),
  }
}

export async function unsubscribeEmail(email) {
  const result = await addUnsubscribe(email, 'manual')
  if (!result.email?.includes('@')) throw new Error('Enter a valid email to unsubscribe.')
  return { ...result, status: await getStatus() }
}

export async function listOutreachContacts(opts) {
  return listContacts(opts)
}

export async function createOutreachContact(body) {
  const contact = await addContact(body)
  return { contact, status: await getStatus() }
}

export async function patchOutreachContact(body) {
  const contact = await updateContact(body)
  return { contact, status: await getStatus() }
}

export async function removeOutreachContact(email) {
  const result = await deleteContact(email)
  return { ...result, status: await getStatus() }
}

export async function resetOutreachSent(email) {
  const result = await clearContactSent(email)
  return { ...result, status: await getStatus() }
}

export async function restoreOutreachContact(email) {
  const result = await resubscribeContact(email)
  return { ...result, status: await getStatus() }
}

/** Env kill-switch for the daily social-cron outreach step. */
export async function markOutreachReplied(email, replied) {
  return { ...(await markContactReplied(email, replied)), status: await getStatus() }
}

export function outreachCronEnabled() {
  const raw = String(process.env.SHALCONNECTS_OUTREACH_CRON || '')
    .trim()
    .toLowerCase()
  return raw === '1' || raw === 'true' || raw === 'yes' || raw === 'on'
}

/**
 * Fire-and-forget continuation so outreach gets its own serverless time budget
 * after the main social/newsletter cron finishes (Hobby: one cron job).
 */
export async function kickShalOutreachCron() {
  if (outreachCronEnabled()) await kickCron('shalOutreach=1')
}

export { getStatus, getSendProgress, outreachLetter, preClean, resumeSending, scanSitesRun, tryOnSite }
