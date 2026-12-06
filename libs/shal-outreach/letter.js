/** ShalConnects outreach letter (canonical for /dashboard/outreach). */

export const WORK_URL = 'https://www.shalconnects.com/work'
export const FROM_ADDRESS = 'hello@shalconnects.com'
export const DAILY_CAP = 100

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

const PITCH = {
  shopify: 'I help Shopify store owners get more sales from the traffic they already have: faster pages, a clearer path to checkout, and small design fixes that build trust.',
  woocommerce: 'I help WooCommerce store owners get more sales from the traffic they already have: faster pages, a clearer path to checkout, and small design fixes that build trust.',
  site: 'I build and refresh websites for small businesses: fast, mobile-friendly sites that turn visitors into enquiries and sales.',
}
const WHAT_I_DO = { shopify: 'fix and build Shopify stores', woocommerce: 'fix and build WooCommerce stores', site: 'build and fix websites for small businesses' }
const escapeHtml = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/**
 * A short, plain email that reads like one person writing to another (designed newsletters land in
 * Promotions or spam). With `personal` (from personalize.js) it opens with their business and one real
 * finding plus a free tip; without it, the plain version names their site and asks for an easy "yes".
 */
export function outreachLetter({ name = '', email = 'you@yourstore.com', platform = 'site', track, personal = null } = {}) {
  const domain = email.split('@')[1]
  const kind = PITCH[platform] ? platform : 'site'
  const hi = `Hi${name.trim() ? ` ${name.trim()}` : ''},`
  const body = track === 'agency'
    ? [
        personal?.opener || `I came across ${domain}.`,
        "I'm a Shopify and WooCommerce developer (ShalConnects, since 2017) and I take on overflow work for agencies, white-label: theme builds and fixes, speed work and store migrations. You keep the client; I deliver under your name, on your deadlines.",
        `Some recent work: ${WORK_URL}`,
        'If you ever have more projects than hands, would a quick chat be useful? Just reply "yes".',
      ]
    : personal
    ? [
        personal.opener,
        [personal.finding, personal.tip].filter(Boolean).join(' '),
        `I ${WHAT_I_DO[kind]} (recent work: ${WORK_URL}). ${personal.finding ? `Want me to send the other things I'd change on ${domain}` : `Want me to send 3 quick improvements I'd make to ${domain}`}? Just reply "yes".`,
      ]
    : [
        `I came across ${domain} and had a quick look at the ${kind === 'site' ? 'site' : 'store'}.`,
        `${PITCH[kind]} Some recent work: ${WORK_URL}`,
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
