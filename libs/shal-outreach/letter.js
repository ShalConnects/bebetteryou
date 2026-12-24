/** ShalConnects outreach letter (canonical for /dashboard/outreach). */

export const WORK_URL = 'https://www.shalconnects.com/work'
export const FROM_ADDRESS = 'hello@shalconnects.com'
export const DAILY_CAP = 20
/** No sends before this day (offices are closed over Christmas). */
export const START_DAY = '2026-12-28'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i
const BAD_LOCAL = /^(noreply|no-reply|donotreply|do-not-reply|mailer-daemon|postmaster)$/i

export function isValidEmail(email) {
  const e = String(email || '').trim().toLowerCase()
  if (!EMAIL.test(e) || e === FROM_ADDRESS) return false
  const [local, domain] = e.split('@')
  if (!local || !domain || !domain.includes('.') || BAD_LOCAL.test(local)) return false
  return true
}

/** Always ShalConnects from — never BeBetterYou FROM_EMAIL. */
export function resolveFrom() {
  const raw = (process.env.SHALCONNECTS_FROM || '').trim()
  if (raw.includes('@')) return raw
  return `ShalConnects <${FROM_ADDRESS}>`
}

/** Who Sal is, in every version: real clients and experience, one paragraph. */
const CREDENTIALS =
  "I've run ShalConnects since 2017: eBay listing templates for Tiger Cues, Halex Dental and SDH Collections, custom Shopify OS 2.0 theme built to a strict UI spec, and WordPress/WooCommerce stores like FutureMobilez. I also spent 3 years at AutoDS supporting eBay and dropshipping sellers, worked as a Customer Support Manager, and publish my own apps on Google Play."
const escapeHtml = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/**
 * A short, plain email that reads like one person writing to another (designed newsletters land in
 * Promotions or spam). With `personal` (from personalize.js) it opens with their business and one real
 * finding plus a free tip; without it, the plain version names their site and asks for an easy "yes".
 */
export function outreachLetter({ name = '', email = 'you@yourstore.com', platform = 'site', track, personal = null } = {}) {
  const domain = email.split('@')[1]
  const store = ['shopify', 'woocommerce'].includes(platform)
  const hi = `Hi${name.trim() ? ` ${name.trim()}` : ''},`
  const body = track === 'agency'
    ? [
        personal?.opener || `I came across ${domain}.`,
        CREDENTIALS,
        'I take on overflow work for agencies, white-label: theme builds and fixes, speed work and store migrations. You keep the client; I deliver under your name, on your deadlines.',
        `Some recent work: ${WORK_URL}`,
        'If you ever have more projects than hands, would a quick chat be useful? Just reply "yes".',
      ]
    : personal
    ? [
        personal.opener,
        [personal.finding, personal.tip].filter(Boolean).join(' '),
        `${CREDENTIALS} Recent work: ${WORK_URL}`,
        `${personal.finding ? `Want me to send the other things I'd change on ${domain}` : `Want me to send 3 quick improvements I'd make to ${domain}`}? Just reply "yes".`,
      ]
    : [
        `I came across ${domain} and had a quick look at the ${store ? 'store' : 'site'}.`,
        `${CREDENTIALS} Recent work: ${WORK_URL}`,
        `Want me to send 3 quick improvements I'd make to ${domain}? Just reply "yes". No cost and no call needed.`,
      ]
  const subject = personal?.subject || (track === 'agency' ? `Overflow Shopify help for ${domain}` : `Quick idea for ${domain}`)
  const text = [hi, ...body.filter(Boolean), 'Shalauddin Kader\nShalConnects · shalconnects.com', 'Not for you? Reply "no" and I won\'t email again.'].join('\n\n')
  const html = text
    .split('\n\n')
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>').replace(WORK_URL, `<a href="${WORK_URL}">${WORK_URL}</a>`)}</p>`)
    .join('\n')
  return { subject, text, html }
}

function isCsvHeaderRow(cells) {
  if (!cells.length) return false
  const normalized = cells.map((c) => c.toLowerCase()).filter(Boolean)
  if (!normalized.length) return false
  // Skip "email,name" / "name,email" / single "email" header lines.
  return normalized.every((c) => /^(name|email|e-mail|mail)$/i.test(c))
}

export function parseList(text) {
  const people = []
  const removed = []
  const seen = new Set()
  const removedSeen = new Set()

  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const cells = line.split(',').map((s) => s.trim().replace(/^"|"$/g, ''))
    if (isCsvHeaderRow(cells)) continue
    const emailCell = cells.find((c) => /@/.test(c))
    if (!emailCell) {
      const key = `no-email:${line.toLowerCase()}`
      if (!removedSeen.has(key)) {
        removedSeen.add(key)
        removed.push({ email: line, reason: 'no-email' })
      }
      continue
    }
    const email = emailCell.toLowerCase()
    if (!isValidEmail(email)) {
      const key = `invalid:${email}`
      if (!removedSeen.has(key)) {
        removedSeen.add(key)
        removed.push({ email, reason: 'invalid' })
      }
      continue
    }
    if (seen.has(email)) {
      removed.push({ email, reason: 'duplicate' })
      continue
    }
    const name = cells.find((c) => c && c.toLowerCase() !== email && !EMAIL.test(c)) || ''
    seen.add(email)
    people.push({ name: /^(name|email)$/i.test(name) ? '' : name, email })
  }

  return { people, removed }
}

export function selectBatch(people, blocked, room) {
  if (room <= 0) return []
  const skip = new Set(blocked.map((e) => String(e).toLowerCase()))
  return people.filter((p) => !skip.has(p.email)).slice(0, room)
}
