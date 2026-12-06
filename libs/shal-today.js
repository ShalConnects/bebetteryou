import { connectDB } from '@/libs/mongo'
import ShalDay from '@/models/ShalDay'
import { news } from '@/config/news'
import { get, rssItems } from '@/libs/rss'
import { leads } from '@/config/leads'
import { pickLeads } from '@/libs/shal-leads'

const DAY = 864e5
const iso = (ms) => new Date(ms).toISOString().slice(0, 10)
const newest = (a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0)

/** Days are Bangladesh dates (YYYY-MM-DD). */
export const bdDate = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' })

async function save(date, patch) {
  await connectDB()
  return ShalDay.findOneAndUpdate({ date }, { $set: patch }, { upsert: true, new: true }).lean()
}

/** `[{ label, items }]` per topic; a dead feed is skipped, a headline already shown under an earlier topic is not repeated. */
export async function pickNews(read = (url) => get(url).then((r) => r.text())) {
  const lists = await Promise.all(news.topics.map(({ feeds }) => Promise.all(feeds.map((url) => read(url).catch(() => '')))))
  const seen = new Set()
  return news.topics.map(({ label }, i) => {
    const unique = new Map(lists[i].flatMap(rssItems).map((it) => [it.title, it]))
    const items = [...unique.values()].filter((it) => it.title && !seen.has(it.title)).sort(newest).slice(0, news.perTopic)
    items.forEach((it) => seen.add(it.title))
    return { label, items }
  })
}

export const refreshNews = async (date = bdDate()) => (await save(date, { news: await pickNews(), newsAt: new Date() })).news
export const refreshLeads = async (date = bdDate()) => (await save(date, { leads: await pickLeads(), leadsAt: new Date() })).leads
const fresh = (at, hours) => at && Date.now() - at < hours * 36e5

/** `note` = check in (blank note is fine); `null` = undo today's check-in. */
export const setGym = async (note, date = bdDate()) =>
  (await save(date, { gym: note == null ? null : { note: String(note).trim().slice(0, 200), at: new Date() } })).gym

/** Check-ins per week (weeks start Saturday), this week first. */
export function weekCounts(dates, today = bdDate(), weeks = 4) {
  const sat = Date.parse(today) - ((new Date(today).getUTCDay() + 1) % 7) * DAY
  return Array.from({ length: weeks }, (_, w) => {
    const [from, to] = [iso(sat - 7 * w * DAY), iso(sat - 7 * (w - 1) * DAY)]
    return dates.filter((d) => d >= from && d < to).length
  })
}

/** Today's headlines (refetched when missing or older than `news.maxAgeHours`) and the last 5 weeks of check-ins, newest first. */
export async function readToday(date = bdDate()) {
  await connectDB()
  const [day, rows] = await Promise.all([
    ShalDay.findOne({ date }).lean(),
    ShalDay.find({ gym: { $ne: null }, date: { $gte: iso(Date.parse(date) - 35 * DAY) } }).sort({ date: -1 }).lean(),
  ])
  let leadsError = ''
  const newsOk = day?.news?.some((t) => t.items.length) && fresh(day.newsAt, news.maxAgeHours)
  const [headlines, posts] = await Promise.all([
    newsOk ? day.news : refreshNews(date).catch(() => day?.news || []),
    fresh(day?.leadsAt, leads.maxAgeHours) ? day.leads : refreshLeads(date).catch((e) => ((leadsError = e.message), day?.leads || [])),
  ])
  return { date, news: headlines, newsAt: newsOk ? day.newsAt : new Date(), leads: posts, leadsError, gyms: rows.map((r) => ({ date: r.date, note: r.gym.note })) }
}
