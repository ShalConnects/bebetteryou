import { connectDB } from '@/libs/mongo'
import { logInfo } from '@/libs/logger'
import { ShalOutreachContact } from '@/models/ShalOutreach'
import { addUnsubscribe, day } from './store.js'

/** Reoon's free plan refills 20 checks a day; the cap keeps the one-time credits untouched. */
export const VERIFY_DAILY = Number(process.env.REOON_DAILY_CHECKS ?? 20)
const DEAD = ['invalid', 'disabled', 'disposable', 'spamtrap']

export const verifyOn = () => Boolean(process.env.REOON_API_KEY?.trim())

async function reoon(email) {
  const query = new URLSearchParams({ email, key: process.env.REOON_API_KEY.trim(), mode: 'power' })
  const res = await fetch(`https://emailverifier.reoon.com/api/v1/verify?${query}`, { signal: AbortSignal.timeout(90_000) })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.status || data.status === 'error') throw new Error(data.reason || data.message || `Reoon ${res.status}`)
  return data.status
}

/**
 * Checks not-yet-checked people with Reoon (at most today's free checks, 5 at a time) and returns the ones marked safe.
 * Dead addresses are stopped for good; catch-all, unknown and the like are just skipped. Stops on the first API error (usually no credits left).
 * Returns `{ safe, note }`; `note` says why nothing was checked (shown on the dashboard).
 */
export async function verifyPeople(people) {
  await connectDB()
  const left = Math.max(0, VERIFY_DAILY - (await ShalOutreachContact.countDocuments({ 'verified.day': day() })))
  const queue = people.slice(0, left)
  const safe = []
  let note = left ? (queue.length ? '' : 'No unchecked addresses left to verify.') : `Today's ${VERIFY_DAILY} checks are used up.`
  for (let i = 0; i < queue.length; i += 5) {
    const results = await Promise.allSettled(queue.slice(i, i + 5).map((p) => reoon(p.email)))
    for (const [j, r] of results.entries()) {
      const p = queue[i + j]
      if (r.status === 'rejected') continue
      await ShalOutreachContact.updateOne({ email: p.email }, { $set: { verified: { status: r.value, day: day() } } })
      if (DEAD.includes(r.value)) await addUnsubscribe(p.email, 'email-invalid')
      if (r.value === 'safe') safe.push(p)
    }
    const failed = results.find((r) => r.status === 'rejected')
    if (failed) {
      note = `Reoon: ${failed.reason?.message}`
      logInfo('Reoon check stopped', { error: failed.reason?.message })
      break
    }
  }
  return { safe, note }
}
