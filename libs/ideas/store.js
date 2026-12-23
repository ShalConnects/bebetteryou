import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import { ytTrends } from '@/config/yt-trends'
import { mongoUri } from '@/libs/mongo-uri'

const dataFile = path.join(process.cwd(), 'data/ideas.json')
const pick = (r) => ({ id: String(r._id || r.id), text: r.text, tag: r.tag || '', done: Boolean(r.done), day: r.day || '', link: r.link || '', scheduled: Boolean(r.scheduled), pinned: Boolean(r.pinned), ignored: Boolean(r.ignored), createdAt: r.createdAt })

async function model() {
  const { connectDB } = await import('@/libs/mongo')
  const Idea = (await import('@/models/Idea')).default
  await connectDB()
  return Idea
}

function readLocal() {
  try {
    return JSON.parse(fs.readFileSync(dataFile, 'utf8'))
  } catch {
    return []
  }
}
const writeLocal = (rows) => fs.writeFileSync(dataFile, JSON.stringify(rows, null, 2))

/** Open ideas first, newest first; ignored ones are left out unless `withIgnored` (so the idea finder doesn't suggest them again). Live: Mongo. This Mac without MONGODB_URI: data/ideas.json. */
export async function readIdeas({ withIgnored = false } = {}) {
  const rows = mongoUri() ? await (await model()).find().lean() : process.env.VERCEL ? [] : readLocal()
  return rows.map(pick).filter((i) => withIgnored || !i.ignored).sort((a, b) => a.done - b.done || new Date(b.createdAt) - new Date(a.createdAt))
}

/** For Today: how many of your own notes are still open (YT trend chats have their own panel). */
export async function countOpenIdeas() {
  if (mongoUri()) return (await model()).countDocuments({ done: false, ignored: { $ne: true }, tag: { $ne: ytTrends.tag } })
  return process.env.VERCEL ? 0 : readLocal().filter((r) => !r.done && !r.ignored && r.tag !== ytTrends.tag).length
}

/** No `id`: add `{ text, tag }`. With `id`: apply `patch` (`text`, `tag`, `done`, `day`, `link`, `scheduled`, `pinned`, `ignored`) or `remove`. Returns null if the idea is gone. */
export async function saveIdea({ id, remove, ...patch }) {
  if (mongoUri()) {
    const Idea = await model()
    if (!id) return pick(await Idea.create(patch))
    if (!/^[a-f\d]{24}$/i.test(id)) return null
    if (remove) return (await Idea.deleteOne({ _id: id })).deletedCount ? { id } : null
    const row = await Idea.findByIdAndUpdate(id, patch, { new: true }).lean()
    return row && pick(row)
  }
  const rows = readLocal()
  if (!id) {
    const row = { id: crypto.randomUUID(), tag: '', done: false, createdAt: new Date().toISOString(), ...patch }
    writeLocal([...rows, row])
    return row
  }
  const row = rows.find((r) => r.id === id)
  if (!row) return null
  writeLocal(remove ? rows.filter((r) => r !== row) : rows.map((r) => (r === row ? Object.assign(r, patch) : r)))
  return remove ? { id } : pick(row)
}
