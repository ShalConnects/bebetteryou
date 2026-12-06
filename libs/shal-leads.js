import { leads } from '@/config/leads'
import { get, rssItems } from '@/libs/rss'

const UA = { headers: { 'User-Agent': 'web:shalconnects-dashboard:v1 (by hello@shalconnects.com)' } }
const newest = (a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0)

/** Newest matching posts across the lead feeds, one per link; a feed that fails is skipped. */
export async function pickLeads(read = (url) => get(url, UA).then((r) => (r.ok ? r.text() : ''))) {
  const lists = await Promise.all(leads.feeds.map((url) => read(url).catch(() => '')))
  const unique = new Map(lists.flatMap(rssItems).map((it) => [it.link, it]))
  return [...unique.values()]
    .filter((it) => it.link && leads.match.test(it.title) && !leads.skip.test(it.title))
    .sort(newest)
    .slice(0, leads.max)
}
