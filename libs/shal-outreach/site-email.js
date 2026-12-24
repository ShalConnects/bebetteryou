import { connectDB } from '@/libs/mongo'
import { ShalOutreachContact, ShalOutreachStop } from '@/models/ShalOutreach'
import { CLEAN_REASONS, cleanReason } from './clean.js'
import { isValidEmail } from './letter.js'
import { addUnsubscribe, day, loadSentEmails, loadStoppedEmails } from './store.js'

const NOT_FOR_US = /^(no-?reply|careers?|jobs?|hr|recruit\w*|privacy|legal|dmca|abuse|press|webmaster|returns?|talent|tickets?|ir|invest\w*|media|partners?|affiliates?|it|billing|accounts?|invoices?|security|(first|last|your|user)?\.?-?_?(name|email)|firstname|lastname|you|user|example|test)@/
/** Bump when the rules above change, so every waiting site is read again. */
const RULES = 2
const GENERAL = /^(info|hello|contact|sales|enquir\w*|inquir\w*|office|admin|support|hi|mail)@/
const domainOf = (email) => email.split('@')[1]
const sameSite = (a, b) => a === b || a.endsWith(`.${b}`) || b.endsWith(`.${a}`)

/** Cloudflare hides addresses as hex: the first byte is the key for the rest. */
const uncloak = (hex) => hex.match(/../g).slice(1).map((b) => String.fromCharCode(parseInt(b, 16) ^ parseInt(hex.slice(0, 2), 16))).join('')

/** Every address on the page that belongs to `domain`, best one to write to first. */
export function emailsIn(html, domain) {
  const text = html
    .replace(/(?:data-cfemail="|email-protection#)((?:[0-9a-f]{2})+)/gi, (_, hex) => ` ${uncloak(hex)} `)
    .replace(/&#0*64;|&#x0*40;|%40/gi, '@')
    .replace(/&#0*46;/g, '.')
    .replace(/\\u003[ce]|\\[nrt]|%20|&nbsp;/gi, ' ')
  const found = (text.match(/[a-z0-9._+-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+/gi) || []).map((e) => e.toLowerCase())
  return [...new Set(found)]
    .filter((e) => isValidEmail(e) && !NOT_FOR_US.test(e) && sameSite(domainOf(e), domain))
    .sort((a, b) => GENERAL.test(b) - GENERAL.test(a))
}

async function open(url) {
  try {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'Mozilla/5.0 (site check)' } })
    return res.ok ? { url: res.url || url, html: (await res.text()).slice(0, 2_000_000) } : null
  } catch {
    return null
  }
}

/** Reads the homepage, then up to 3 contact/about pages, until an address turns up. `null` when the site won't open. */
export async function siteEmails(domain) {
  const home = (await open(`https://${domain}`)) || (await open(`https://www.${domain}`)) || (await open(`http://${domain}`))
  if (!home) return null
  const host = new URL(home.url).hostname.replace(/^www\./, '')
  const links = [...home.html.matchAll(/href=["']([^"'#]+)["']/gi)]
    .map(([, href]) => (URL.canParse(href, home.url) ? new URL(href, home.url) : null))
    .filter((u) => u && /^https?:$/.test(u.protocol) && sameSite(u.hostname.replace(/^www\./, ''), host) && /contact|about|kontakt|impressum/i.test(u.pathname))
    .sort((a, b) => /contact|kontakt/i.test(b.pathname) - /contact|kontakt/i.test(a.pathname))
    .map((u) => u.href)
  const pages = [...new Set(links.length ? links : [new URL('/contact', home.url).href, new URL('/pages/contact', home.url).href])].slice(0, 3)
  let emails = emailsIn(home.html, domain)
  for (const url of pages) {
    if (emails.length) break
    emails = emailsIn((await open(url))?.html || '', domain)
  }
  return emails
}

/**
 * Looks for a current address on the sites of the next `limit` waiting businesses and saves it as `siteEmail`.
 * Businesses already mailed, or where someone opted out, are left alone. Never sends or changes who gets mailed.
 */
export async function findSiteEmails({ limit = 200, concurrency = 25, deadline = Date.now() + 240_000 } = {}) {
  await connectDB()
  const [sent, stopped, optedOut, rows] = await Promise.all([
    loadSentEmails(),
    loadStoppedEmails(),
    ShalOutreachStop.find({ reason: { $nin: CLEAN_REASONS } }, { email: 1, _id: 0 }).lean(),
    ShalOutreachContact.find({ site: { $exists: true }, 'siteEmail.rules': { $ne: RULES } }, { email: 1, _id: 0 }).sort({ createdAt: 1 }).lean(),
  ])
  const skip = new Set(stopped)
  const done = new Set([...sent, ...optedOut].map((r) => domainOf(r.email)))
  const byDomain = new Map()
  for (const { email } of rows) {
    const domain = domainOf(email)
    if (!skip.has(email) && !done.has(domain) && !cleanReason(email)) byDomain.set(domain, [...(byDomain.get(domain) || []), email])
  }
  const queue = [...byDomain].slice(0, limit)
  const results = []
  let i = 0
  const worker = async () => {
    while (i < queue.length && Date.now() < deadline) {
      const [domain, ours] = queue[i++]
      const emails = await siteEmails(domain)
      const match = emails?.find((e) => ours.includes(e))
      const result = !emails ? 'closed' : match ? 'same' : emails.length ? 'different' : 'none'
      const email = match || emails?.[0] || ''
      await ShalOutreachContact.updateMany({ email: { $in: ours } }, { $set: { siteEmail: { result, email, day: day(), rules: RULES } } })
      results.push({ domain, ours, result, email })
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker))
  const count = (r) => results.filter((x) => x.result === r).length
  return { checked: results.length, same: count('same'), different: count('different'), none: count('none'), closed: count('closed'), left: byDomain.size - results.length, results }
}

/**
 * Puts the found addresses in line for sending: marks each one safe and stops the older addresses of the same business
 * ('replaced'). Domains in `skip` are stopped as a poor fit instead.
 */
export async function queueSiteEmails({ skip = [] } = {}) {
  await connectDB()
  const [sent, stopped, rows] = await Promise.all([
    loadSentEmails(),
    loadStoppedEmails(),
    ShalOutreachContact.find({ 'siteEmail.rules': RULES, 'siteEmail.email': { $nin: ['', null] }, 'verified.by': { $ne: 'site' } }).sort({ createdAt: 1 }).lean(),
  ])
  const blocked = new Set([...sent.map((s) => s.email), ...stopped])
  const drop = new Set(skip)
  let queued = 0
  let skipped = 0
  for (const row of rows) {
    if (blocked.has(row.email)) continue
    const { email } = row.siteEmail
    if (drop.has(domainOf(row.email)) || blocked.has(email)) {
      await addUnsubscribe(row.email, 'poor-fit')
      skipped += 1
      continue
    }
    const { modifiedCount, upsertedCount } = await ShalOutreachContact.updateOne(
      { email, 'verified.by': { $ne: 'site' } },
      { $set: { verified: { status: 'safe', by: 'site' }, site: row.site, siteEmail: row.siteEmail, ...(row.track && { track: row.track }) } },
      { upsert: !(await ShalOutreachContact.exists({ email })) }
    )
    queued += modifiedCount + upsertedCount
    if (email !== row.email) await addUnsubscribe(row.email, 'replaced')
  }
  return { queued, skipped }
}
