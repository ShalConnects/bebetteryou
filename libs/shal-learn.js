import { connectDB } from '@/libs/mongo'
import { askJson } from '@/libs/ai'
import { learn } from '@/config/learn'
import { bdDate } from '@/libs/shal-today'
import ShalDay from '@/models/ShalDay'

const WIKI = 'https://en.wikipedia.org/w/api.php'
const GAMES = ['quiz', 'thisorthat', 'chrono']
const pick = (list, n = Math.random()) => list[Math.floor(n * list.length)]

async function wiki(params) {
  const res = await fetch(`${WIKI}?${new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params })}`, {
    headers: { 'User-Agent': 'BeBetterYou dashboard (hello@shalconnects.com)' },
  })
  if (!res.ok) throw new Error(`Wikipedia ${res.status}`)
  return res.json()
}

/** A real, long-enough article for the topic, from its well-read results (not obscure stubs): `{ title, text, url }`. */
export async function findArticle(topic, rand = Math.random) {
  for (let tries = 0; tries < 4; tries++) {
    const { query } = await wiki({ action: 'query', list: 'search', srsearch: pick(topic.searches, rand()), srlimit: '20', sroffset: String(Math.floor(rand() * 60)), srqiprofile: 'popular_inclinks_pv' })
    const hit = pick(query?.search || [], rand())
    if (!hit) continue
    const { query: page } = await wiki({ action: 'query', prop: 'extracts', explaintext: '1', exsectionformat: 'plain', titles: hit.title })
    const text = page?.pages?.[0]?.extract || ''
    if (text.length > 1500) return { title: hit.title, text: text.slice(0, 6000), url: `https://en.wikipedia.org/wiki/${encodeURIComponent(hit.title.replace(/ /g, '_'))}` }
  }
  throw new Error(`No good ${topic.label} article found`)
}

const GAME_SHAPE = {
  quiz: '"game": { "type": "quiz", "questions": [3 × { "q", "options": [4 strings], "answer": index, "why" }] }',
  thisorthat: '"game": { "type": "thisorthat", "questions": [4 × { "q", "options": [2 strings], "answer": index, "why" }] }',
  chrono: '"game": { "type": "chrono", "events": [4 × { "text", "year" }] } (events in the article, year as a number, negative for BC)',
}

/** Article → `{ title, paragraphs, game }`, using only facts from the article. */
export async function writeLesson(article, game) {
  const lesson = await askJson({
    models: learn.models,
    maxTokens: 1200,
    system:
      'You turn an encyclopedia article into a 2-minute lesson for a curious adult. Use only facts stated in the article. Plain, lively English, no hype. Reply with JSON only.',
    prompt: `Article "${article.title}":\n${article.text}\n\nReply as { "title": short catchy title, "paragraphs": [3 or 4 short paragraphs, each under 60 words, the most surprising idea first], ${GAME_SHAPE[game]} }`,
  })
  const g = lesson.game
  const ok =
    lesson.title &&
    lesson.paragraphs?.length >= 2 &&
    g?.type === game &&
    (game === 'chrono' ? g.events?.length >= 3 && g.events.every((e) => Number.isFinite(+e.year)) : g.questions?.every((q) => q.options?.[q.answer] != null))
  if (!ok) throw new Error('The lesson came back incomplete. Try again.')
  return { title: lesson.title, paragraphs: lesson.paragraphs, game: g }
}

/** Adds a lesson to the day (topics and games take turns by how many lessons exist). */
export async function nextLesson(date = bdDate()) {
  await connectDB()
  const [day, total] = await Promise.all([ShalDay.findOne({ date }, { lessons: 1 }).lean(), ShalDay.aggregate([{ $project: { n: { $size: { $ifNull: ['$lessons', []] } } } }, { $group: { _id: null, n: { $sum: '$n' } } }])])
  if ((day?.lessons?.length || 0) >= learn.perDay) throw new Error(`That's ${learn.perDay} lessons today. More tomorrow.`)
  const n = total[0]?.n || 0
  const topic = learn.topics[n % learn.topics.length]
  const article = await findArticle(topic)
  const lesson = { topic: topic.label, ...(await writeLesson(article, GAMES[n % GAMES.length])), source: { title: article.title, url: article.url }, learned: false }
  return (await ShalDay.findOneAndUpdate({ date }, { $push: { lessons: lesson } }, { upsert: true, new: true }).lean()).lessons
}

/** The daily run makes the first lesson; later runs the same day leave it alone. */
export async function ensureLesson(date = bdDate()) {
  await connectDB()
  const day = await ShalDay.findOne({ date }, { lessons: 1 }).lean()
  return day?.lessons?.length ? day.lessons : nextLesson(date)
}

export async function markLearned(i, date = bdDate()) {
  await connectDB()
  await ShalDay.updateOne({ date }, { $set: { [`lessons.${Number(i)}.learned`]: true } })
}

/** Days in a row (ending today or yesterday) with a lesson marked learned. */
export function streak(dates, today = bdDate()) {
  const set = new Set(dates)
  const day = (d, back) => new Date(Date.parse(d) - back * 864e5).toISOString().slice(0, 10)
  let start = set.has(today) ? 0 : 1
  let n = 0
  while (set.has(day(today, start + n))) n++
  return n
}

/** Today's lessons, earlier ones (last 14 days) and the streak. */
export async function readLearn(date = bdDate()) {
  await connectDB()
  const rows = await ShalDay.find({ 'lessons.0': { $exists: true } }, { date: 1, lessons: 1 }).sort({ date: -1 }).limit(30).lean()
  const today = rows.find((r) => r.date === date)?.lessons || []
  const earlier = rows.filter((r) => r.date !== date).slice(0, 14).flatMap((r) => r.lessons.map((l) => ({ ...l, date: r.date })))
  return { today, earlier, streak: streak(rows.filter((r) => r.lessons.some((l) => l.learned)).map((r) => r.date), date), perDay: learn.perDay }
}
