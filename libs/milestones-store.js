import fs from 'fs'
import path from 'path'
import { mongoUri } from '@/libs/mongo-uri'

const dataFile = path.join(process.cwd(), 'data/milestones.json')

const readLocal = () => {
  try {
    return JSON.parse(fs.readFileSync(dataFile, 'utf8'))
  } catch {
    return {}
  }
}

async function model() {
  const { connectDB } = await import('@/libs/mongo')
  const Milestone = (await import('@/models/Milestone')).default
  await connectDB()
  return Milestone
}

/** `{ "yt-views:10000": isoDate }` for every step seen as passed. Live: Mongo. This Mac without MONGODB_URI: data/milestones.json. */
export async function readReached() {
  if (mongoUri()) return Object.fromEntries((await (await model()).find().lean()).map((r) => [r.key, r.at]))
  return process.env.VERCEL ? {} : readLocal()
}

/** Save steps first seen as passed (`{ key: isoDate }`); one already saved keeps its date. */
export async function saveReached(entries) {
  if (mongoUri()) {
    await (await model()).bulkWrite(Object.entries(entries).map(([key, at]) => ({ updateOne: { filter: { key }, update: { $setOnInsert: { at } }, upsert: true } })))
  } else {
    fs.writeFileSync(dataFile, JSON.stringify({ ...entries, ...readLocal() }, null, 2))
  }
}
