import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import { mongoUri } from '@/libs/mongo-uri'

const dataFile = path.join(process.cwd(), 'data/ideas.json')
const pick = (r) => ({ id: String(r._id || r.id), text: r.text, tag: r.tag || '', done: Boolean(r.done), createdAt: r.createdAt })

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

/** Open ideas first, newest first. Live: Mongo. This Mac without MONGODB_URI: data/ideas.json. */
export async function readIdeas() {
  const rows = mongoUri() ? await (await model()).find().lean() : process.env.VERCEL ? [] : readLocal()
  return rows.map(pick).sort((a, b) => a.done - b.done || new Date(b.createdAt) - new Date(a.createdAt))
}

/** `{ text, tag }` adds; `{ id, done?, delete? }` ticks or removes. */
export async function saveIdea({ id, text, tag = '', done, delete: remove }) {
  if (mongoUri()) {
    const Idea = await model()
    if (!id) return pick(await Idea.create({ text, tag }))
    if (remove) return Idea.deleteOne({ _id: id })
    return pick(await Idea.findByIdAndUpdate(id, { done: Boolean(done) }, { new: true }).lean())
  }
  const rows = readLocal()
  if (!id) {
    const row = { id: crypto.randomUUID(), text, tag, done: false, createdAt: new Date().toISOString() }
    writeLocal([...rows, row])
    return row
  }
  writeLocal(remove ? rows.filter((r) => r.id !== id) : rows.map((r) => (r.id === id ? { ...r, done: Boolean(done) } : r)))
}
