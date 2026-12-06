import { connectDB } from '@/libs/mongo'
import ShalDay from '@/models/ShalDay'
import { news } from '@/config/news'
import { get, rssItems } from '@/libs/rss'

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


/** `note` = check in (blank note is fine); `null` = undo today's check-in. */
export const setGym = async (note, date = bdDate()) =>
  (await save(date, { gym: note == null ? null : { note: String(note).trim().slice(0, 200), at: new Date() } })).gym

/** `done` = today's lead hunt (Find work) is done; false undoes it. */
export const setWork = async (done, date = bdDate()) => (await save(date, { work: done ? { at: new Date() } : null })).work

/** Days in a row (ending today or yesterday) among `dates`. */
export function streak(dates, today = bdDate()) {
  const set = new Set(dates)
  const day = (back) => iso(Date.parse(today) - back * DAY)
  const start = set.has(today) ? 0 : 1
  let n = 0
  while (set.has(day(start + n))) n++
  return n
}

/** Check-ins per week (weeks start Saturday), this week first. */
export function weekCounts(dates, today = bdDate(), weeks = 4) {
  const sat = Date.parse(today) - ((new Date(today).getUTCDay() + 1) % 7) * DAY
  return Array.from({ length: weeks }, (_, w) => {
    const [from, to] = [iso(sat - 7 * w * DAY), iso(sat - 7 * (w - 1) * DAY)]
    return dates.filter((d) => d >= from && d < to).length
  })
}

/** Today's headlines (refetched when missing or older than `news.maxAgeHours`), the last 5 weeks of gym check-ins and the Find-work streak. */
export async function readToday(date = bdDate()) {
  await connectDB()
  const [day, rows, worked] = await Promise.all([
    ShalDay.findOne({ date }).lean(),
    ShalDay.find({ gym: { $ne: null }, date: { $gte: iso(Date.parse(date) - 35 * DAY) } }).sort({ date: -1 }).lean(),
    ShalDay.distinct('date', { work: { $ne: null }, date: { $gte: iso(Date.parse(date) - 120 * DAY) } }),
  ])
  const fresh = day?.news?.some((t) => t.items.length) && Date.now() - day.newsAt < news.maxAgeHours * 36e5
  const headlines = fresh ? day.news : await refreshNews(date).catch(() => day?.news || [])
  return {
    date,
    news: headlines,
    newsAt: fresh ? day.newsAt : new Date(),
    gyms: rows.map((r) => ({ date: r.date, note: r.gym.note })),
    work: { today: Boolean(day?.work), streak: streak(worked, date) },
  }
}
