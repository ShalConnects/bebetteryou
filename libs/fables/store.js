import fs from 'fs'
import path from 'path'
import { mongoUri } from '@/libs/mongo-uri'

const dataFile = path.join(process.cwd(), 'data/fable-tasks.json')
const pick = (row = {}) => ({ link: row.link || '', done: row.done || {} })

async function model() {
  const { connectDB } = await import('@/libs/mongo')
  const FableTask = (await import('@/models/FableTask')).default
  await connectDB()
  return FableTask
}

function readLocal() {
  try {
    return JSON.parse(fs.readFileSync(dataFile, 'utf8'))
  } catch {
    return {}
  }
}

/** `{ [key]: { link, done } }`. Live: Mongo. This Mac without MONGODB_URI: data/fable-tasks.json. */
export async function readFableTasks() {
  if (mongoUri()) {
    const rows = await (await model()).find().lean()
    return Object.fromEntries(rows.map((r) => [r.key, pick(r)]))
  }
  return process.env.VERCEL ? {} : Object.fromEntries(Object.entries(readLocal()).map(([k, r]) => [k, pick(r)]))
}

/** Merge `{ link?, done? }` into one row; `done` merges per task. */
export async function saveFableTask(key, { link, done = {} }) {
  const all = await readFableTasks()
  const row = { link: link ?? all[key]?.link ?? '', done: { ...all[key]?.done, ...done } }
  if (mongoUri()) {
    await (await model()).updateOne({ key }, { $set: row }, { upsert: true })
  } else {
    fs.writeFileSync(dataFile, JSON.stringify({ ...readLocal(), [key]: row }, null, 2))
  }
  return row
}
