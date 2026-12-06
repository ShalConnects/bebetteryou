import { kickCron } from '@/libs/secret'
import { connectDB } from '@/libs/mongo'
import { ShalOutreachContact } from '@/models/ShalOutreach'
import { addUnsubscribe, loadSentEmails, loadStoppedEmails } from './store.js'

const PARKED = /domain (is|may be) for sale|buy this domain|parked (free|domain)|sedoparking|hugedomains|dan\.com|afternic|this domain has expired|godaddy\.com\/domainsearch|domain is not configured|account (has been )?suspended/i
const PLATFORMS = [
  ['shopify', /cdn\.shopify\.com|Shopify\.theme/],
  ['woocommerce', /woocommerce/i],
  ['wordpress', /wp-content|wp-includes/],
]

const domainOf = (email) => email.split('@')[1]

/**
 * Opens the homepage: `{ live: false }` for dead or parked sites, else `{ live: true, platform, url, html, ms }`
 * (`url` after redirects, `ms` to load the page).
 */
export async function checkSite(domain) {
  for (const url of [`https://${domain}`, `https://www.${domain}`, `http://${domain}`]) {
    try {
      const start = Date.now()
      const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(8000), headers: { 'User-Agent': 'Mozilla/5.0 (site check)' } })
      if (res.status >= 500 || res.status === 404) continue
      const html = (await res.text()).slice(0, 300_000)
      if (PARKED.test(html) || html.length < 200) return { live: false }
      return { live: true, platform: PLATFORMS.find(([, re]) => re.test(html))?.[0] || 'site', url: res.url || url, html, ms: Date.now() - start }
    } catch {
      /* try the next address */
    }
  }
  return { live: false }
}

/**
 * Checks the sites behind not-yet-mailed contacts (one visit per domain, `concurrency` at a time) until `deadline`.
 * Dead or parked sites stop their contacts for good ('site-down'); live ones get `site: { platform, checkedAt }`.
 */
export async function scanSites({ deadline = Date.now() + 200_000, concurrency = 40, limit = 4000 } = {}) {
  await connectDB()
  const [sent, stopped] = await Promise.all([loadSentEmails(), loadStoppedEmails()])
  const skip = new Set([...sent.map((s) => s.email), ...stopped])
  const rows = (await ShalOutreachContact.find({ site: { $exists: false } }, { email: 1, _id: 0 }).sort({ createdAt: 1 }).lean()).filter((r) => !skip.has(r.email))
  const byDomain = new Map()
  for (const r of rows) byDomain.set(domainOf(r.email), [...(byDomain.get(domainOf(r.email)) || []), r])
  const domains = [...byDomain.keys()].slice(0, limit)
  let live = 0
  let dead = 0
  let i = 0
  const worker = async () => {
    while (i < domains.length && Date.now() < deadline) {
      const domain = domains[i++]
      const { live: up, platform } = await checkSite(domain)
      const emails = byDomain.get(domain).map((r) => r.email)
      if (up) {
        live += emails.length
        await ShalOutreachContact.updateMany({ email: { $in: emails } }, { $set: { site: { platform, checkedAt: new Date() } } })
      } else {
        dead += emails.length
        for (const email of emails) await addUnsubscribe(email, 'site-down')
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker))
  const left = byDomain.size - Math.min(i, domains.length)
  return { live, dead, leftDomains: Math.max(0, left) }
}

/** One background run of the scan; it re-kicks itself until every domain is checked. */
export async function scanSitesRun() {
  const result = await scanSites()
  if (result.leftDomains) await kickCron('siteScan=1')
  return result
}
