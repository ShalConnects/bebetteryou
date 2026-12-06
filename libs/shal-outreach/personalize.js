import { askJson } from '@/libs/ai'
import { aiModels } from '@/config/ai'
import { checkSite } from './site.js'

/** Visible words of a page, without scripts and markup. */
const pageText = (html) =>
  html
    .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 3500)

/** Google's mobile speed test (needs PAGESPEED_API_KEY; Google refuses keyless calls most days). */
async function pageSpeed(url) {
  const key = process.env.PAGESPEED_API_KEY?.trim()
  if (!key) throw new Error('PAGESPEED_API_KEY is not set')
  const q = new URLSearchParams({ url, strategy: 'mobile', category: 'performance', key })
  const res = await fetch(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${q}`, { signal: AbortSignal.timeout(50_000) })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error?.message || `PageSpeed ${res.status}`)
  const { lighthouseResult: lh } = data
  const audits = Object.values(lh?.audits || {})
  return {
    score: Math.round((lh?.categories?.performance?.score || 0) * 100),
    loadTime: lh?.audits?.['largest-contentful-paint']?.displayValue,
    pageWeight: lh?.audits?.['total-byte-weight']?.displayValue,
    biggestIssues: audits
      .filter((a) => a.details?.type === 'opportunity' && a.numericValue > 300)
      .sort((a, b) => b.numericValue - a.numericValue)
      .slice(0, 3)
      .map((a) => `${a.title} (saves ~${(a.numericValue / 1000).toFixed(1)}s)`),
  }
}

/** Facts read straight from the homepage, for when Google's test isn't available. */
function ownCheck({ html, url, ms }) {
  const year = Math.max(0, ...[...html.matchAll(/(?:©|&copy;|copyright)\s*(?:\d{4}\s*[-–]\s*)?(\d{4})/gi)].map((m) => +m[1]))
  return {
    secure: url.startsWith('https'),
    mobileReady: /<meta[^>]+name=["']viewport/i.test(html),
    loadSeconds: +(ms / 1000).toFixed(1),
    htmlKb: Math.round(html.length / 1024),
    scripts: (html.match(/<script\b/gi) || []).length,
    copyrightYear: year || null,
    hasEmailSignup: /type=["']email["']/i.test(html),
    hasMetaDescription: /<meta[^>]+name=["']description["'][^>]+content=["'][^"']{20,}/i.test(html),
    hasSocialPreviewImage: /<meta[^>]+property=["']og:image["']/i.test(html),
    imagesMissingAltText: (html.match(/<img\b(?![^>]*\balt=["'][^"']+["'])[^>]*>/gi) || []).length,
    renderBlockingScriptsInHead: ((html.split(/<\/head>/i)[0] || '').match(/<script\b(?![^>]*\b(async|defer|type=["']application\/ld\+json))[^>]*\bsrc=/gi) || []).length,
    hasGoogleBusinessData: /application\/ld\+json/i.test(html),
    hasAnalytics: /googletagmanager|google-analytics|gtag\(|plausible|fbq\(/i.test(html),
  }
}

/**
 * One email's personal parts, from that site's homepage and speed:
 * `{ subject, opener, finding, tip }`, or `null` when the site can't be read (the plain version is sent then).
 */
export async function personalize(domain, track) {
  const site = await checkSite(domain)
  if (!site.live) return null
  if (track === 'agency') return agencyOpener(domain, site)
  let speedNote = 'Google speed score used'
  const speed = await pageSpeed(site.url).catch((e) => ((speedNote = e.name === 'TimeoutError' ? 'Google speed test timed out' : e.message), null))
  const facts = speed ? { googleMobileSpeed: speed } : { ownCheck: ownCheck(site) }
  const out = await askJson({
    models: aiModels,
    maxTokens: 500,
    system:
      'You help a freelance web developer write the personal part of a short cold email to a small business owner. Be specific, plain and warm, never salesy. Use only what the page text and the measured facts show. Reply with JSON only.',
    prompt: `Website: ${domain} (platform: ${site.platform})
Page text: ${pageText(site.html)}
Measured facts: ${JSON.stringify(facts)}

Reply as {
 "opener": one friendly sentence spoken to the owner ("you"/"your") about what their business does or sells, specific enough that it could only be about them, like "Saw that Balanze helps people track where their money goes." (max 22 words; "" if the page text doesn't make it clear),
 "finding": one sentence spoken to the owner about the single fact above that most likely costs them customers or search traffic, with its number or detail${speed ? ' (say it is from Google\'s speed test)' : ''} (e.g. no description for Google, no preview image when the link is shared, images without alt text, scripts slowing the first load, old copyright year); "" only if every fact looks fine,
 "tip": one or two sentences giving one specific, practical fix for that finding and why it helps them get customers (max 45 words; "" if finding is ""),
 "subject": 3 to 6 words, lower case except names, mentioning their business or site, no clickbait
}`,
  })
  const clean = (t, max) => (typeof t === 'string' && t.trim().length <= max ? t.trim() : '')
  const result = { speedNote, platform: site.platform, subject: clean(out.subject, 70), opener: clean(out.opener, 200), finding: clean(out.finding, 250), tip: clean(out.tip, 350) }
  return result.subject && (result.opener || result.finding) ? result : null
}

/** For agencies: never critique their own site; just show we know what they do. `{ subject, opener }` or null. */
async function agencyOpener(domain, site) {
  const out = await askJson({
    models: aiModels,
    maxTokens: 300,
    system: 'You help a freelance Shopify developer write one line of a short email to a web or eCommerce agency, offering white-label help. Use only the page text. Reply with JSON only.',
    prompt: `Agency website: ${domain}
Page text: ${pageText(site.html)}

Reply as {
 "opener": one friendly sentence to the agency about what they do or who they build for, specific to them, like "Saw that Northwind builds Shopify stores for outdoor brands." (max 22 words; "" if unclear),
 "subject": 3 to 6 words, lower case except names, like "overflow shopify help for Northwind"
}`,
  })
  const opener = typeof out.opener === 'string' && out.opener.length <= 200 ? out.opener.trim() : ''
  const subject = typeof out.subject === 'string' && out.subject.length <= 70 ? out.subject.trim() : ''
  return opener && subject ? { platform: site.platform, subject, opener, speedNote: 'agency: no speed check' } : null
}

/** Personal parts for a whole batch, a few sites at a time; a site that fails just gets the plain email. */
export async function personalizeAll(people, concurrency = 10) {
  const out = new Map()
  let i = 0
  const worker = async () => {
    while (i < people.length) {
      const { email, track } = people[i++]
      out.set(email, await personalize(email.split('@')[1], track).catch(() => null))
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker))
  return out
}

/** Sends the personal email for `domain` to `to` (Sal's own inbox), to see what a prospect would get. */
export async function tryOnSite({ to, domain, agency }) {
  const { deliverEmail } = await import('./deliver.js')
  const { outreachLetter } = await import('./letter.js')
  const site = String(domain || '').trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase()
  if (!site.includes('.') || !String(to || '').includes('@')) throw new Error('Give a site (like balanze.cash) and your email address.')
  const track = agency ? 'agency' : undefined
  const personal = await personalize(site, track)
  const letter = outreachLetter({ email: `hello@${site}`, platform: personal?.platform, track, personal })
  const sent = await deliverEmail(String(to).trim(), letter)
  return { id: sent?.id, to, personal: Boolean(personal), speed: personal?.speedNote || 'site could not be read', subject: letter.subject, text: letter.text }
}
