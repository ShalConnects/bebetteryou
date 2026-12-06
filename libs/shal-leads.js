import { leads } from '@/config/leads'
import { get, rssItems } from '@/libs/rss'

const newest = (a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0)
const plain = (t) => t.replace(/<[^>]+>/g, '')
/** Google Alerts wraps each link in a google.com/url redirect; keep the real page. */
const realLink = (link) => new URL(link.replace(/&amp;/g, '&')).searchParams.get('url') || link

/** Newest matching posts across the lead feeds, one per link; a feed that fails is skipped. */
export async function pickLeads(feeds = leads.feeds(), read = (url) => get(url).then((r) => (r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`))))) {
  if (!feeds.length) throw new Error('No lead feeds yet: add Google Alerts RSS links to LEAD_FEEDS in Vercel')
  const errors = []
  const lists = await Promise.all(feeds.map((url) => read(url).catch((e) => (errors.push(e.message), ''))))
  if (errors.length === feeds.length) throw new Error(`Lead feeds failed: ${errors.join(', ')}`)
  const items = lists.flatMap(rssItems).map((it) => ({ ...it, title: plain(it.title), link: realLink(it.link), source: it.source || new URL(realLink(it.link)).hostname.replace(/^www\./, '') }))
  const unique = new Map(items.map((it) => [it.link, it]))
  return [...unique.values()]
    .filter((it) => leads.match.test(it.title) && !leads.skip.test(it.title))
    .sort(newest)
    .slice(0, leads.max)
}
