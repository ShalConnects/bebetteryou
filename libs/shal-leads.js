import { leads } from '@/config/leads'
import { get } from '@/libs/rss'

const UA = 'web:shalconnects-dashboard:v1 (by hello@shalconnects.com)'
const newest = (a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0)

/** Reddit refuses anonymous calls from cloud servers, so this uses a free Reddit app (read-only, app-only login). */
async function redditToken() {
  const id = process.env.REDDIT_CLIENT_ID?.trim()
  const secret = process.env.REDDIT_CLIENT_SECRET?.trim()
  if (!id || !secret) throw new Error('Add REDDIT_CLIENT_ID and REDDIT_CLIENT_SECRET (a free Reddit app) to load leads')
  const res = await get('https://www.reddit.com/api/v1/access_token', {
    method: 'POST',
    headers: { Authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`, 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  })
  const data = await res.json().catch(() => ({}))
  if (!data.access_token) throw new Error(`Reddit login failed: ${data.error || res.status}`)
  return data.access_token
}

/** One search as `[{ title, link, date, source }]`. */
async function search(token, { subs, q, t }) {
  const url = `https://oauth.reddit.com/r/${subs}/search?${new URLSearchParams({ q, restrict_sr: '1', sort: 'new', t, limit: '50' })}`
  const res = await get(url, { headers: { Authorization: `Bearer ${token}`, 'User-Agent': UA } })
  if (!res.ok) throw new Error(`Reddit search ${res.status}`)
  const { data } = await res.json()
  return (data?.children || []).map(({ data: p }) => ({
    title: p.title,
    link: `https://www.reddit.com${p.permalink}`,
    date: new Date(p.created_utc * 1000).toISOString(),
    source: p.subreddit,
  }))
}

/** Newest matching posts across the searches, one per link; a search that fails is skipped. */
export async function pickLeads(find = search) {
  const token = find === search ? await redditToken() : null
  const errors = []
  const lists = await Promise.all(leads.searches.map((s) => find(token, s).catch((e) => (errors.push(e.message), []))))
  if (errors.length === leads.searches.length) throw new Error(`Lead searches failed: ${errors.join(', ')}`)
  const unique = new Map(lists.flat().map((it) => [it.link, it]))
  return [...unique.values()]
    .filter((it) => leads.match.test(it.title) && !leads.skip.test(it.title))
    .sort(newest)
    .slice(0, leads.max)
}
