/**
 * TikTok won't approve our app, so Shorts go up by hand. This gets the week ready:
 *   npm run tiktok-queue                → downloads the next 7 Shorts to ~/Desktop/tiktok-queue (in posting order, with captions.txt)
 *                                          and opens TikTok Studio's upload page
 *   npm run tiktok-queue -- --done      → after you scheduled them: marks those Shorts on TikTok in the dashboard (scheduled until their time, then posted)
 *   npm run tiktok-queue -- --max 14    → a different number of Shorts (default 7)
 *   npm run tiktok-queue -- --from "2026-12-22 19:00"  → gives Shorts marked without a time one post per day from that time (your Mac time)
 */
import { exec } from 'child_process'
import fs from 'fs'
import os from 'os'
import path from 'path'
import mongoose from 'mongoose'
import { mongoUri } from '../libs/mongo-uri.js'
import { shortCaption, tiktokAfter, tiktokQueue, tiktokSlots, withTiktok } from '../libs/fables/plan.js'
import FableTask from '../models/FableTask.js'

const dir = path.join(os.homedir(), 'Desktop', 'tiktok-queue')
const queueFile = path.join(dir, 'queue.json')
const max = Number(process.argv[process.argv.indexOf('--max') + 1]) || 7
const data = JSON.parse(fs.readFileSync('data/fables.json', 'utf8'))

const uri = mongoUri()
if (!uri) throw new Error('MONGODB_URI is needed to read the Shorts and mark them posted')
await mongoose.connect(uri)

if (process.argv.includes('--done')) {
  const queued = JSON.parse(fs.readFileSync(queueFile, 'utf8'))
  for (const { key, at } of queued) {
    const t = await FableTask.findOne({ key }).lean()
    await FableTask.updateOne({ key }, { $set: { results: withTiktok(t?.results, at) } })
  }
  console.log(
    `Marked ${queued.length} Shorts as scheduled on TikTok. The dashboard shows each as scheduled until its time, then as posted.`
  )
} else if (process.argv.includes('--from')) {
  const start = new Date(process.argv[process.argv.indexOf('--from') + 1])
  if (Number.isNaN(start.getTime())) throw new Error('Use --from "YYYY-MM-DD HH:MM"')
  const rows = (await FableTask.find({ key: /^short-/ }).lean())
    .filter((t) => (t.results || []).some((r) => r.id === 'tiktok' && r.ok && !r.at))
    .sort((a, b) => a.key.slice(6) - b.key.slice(6))
  for (const [i, t] of rows.entries()) {
    const at = new Date(start.getTime() + i * 864e5).toISOString()
    await FableTask.updateOne({ key: t.key }, { $set: { results: withTiktok(t.results, at) } })
    console.log(`${t.key} → ${new Date(at).toLocaleString()}`)
  }
  console.log(rows.length ? 'Times saved.' : 'No Shorts without a time.')
} else {
  const tasks = Object.fromEntries((await FableTask.find().lean()).map((t) => [t.key, t]))
  const fable = Object.fromEntries(data.fables.map((f) => [f.n, f]))
  const queue = tiktokQueue(data, tasks, max)
  fs.mkdirSync(dir, { recursive: true })
  // Clear the previous batch so the folder only holds what is queued now.
  for (const old of fs.readdirSync(dir).filter((f) => /^\d\d-short-\d+\.mp4$/.test(f))) fs.unlinkSync(path.join(dir, old))
  const times = tiktokSlots(queue, new Date(), tiktokAfter(tasks))
  const when = (iso) => ({
    local: new Date(iso).toLocaleString(),
    et: new Date(iso).toLocaleString('en-US', { timeZone: 'America/New_York' }),
  })
  const lines = []
  for (const [i, s] of queue.entries()) {
    const t = tasks[`short-${s.n}`]
    const file = `${String(i + 1).padStart(2, '0')}-short-${s.n}.mp4`
    fs.writeFileSync(path.join(dir, file), Buffer.from(await (await fetch(t.videoUrl)).arrayBuffer()))
    const at = when(times[i])
    lines.push(`${file}\nSchedule: ${at.local} (your Mac time) = ${at.et} ET\n\n${shortCaption(s, fable[s.parent])}\n`)
    console.log(`✓ ${file}  ${s.title}`)
  }
  fs.writeFileSync(path.join(dir, 'captions.txt'), lines.join('\n----------------------------------------\n\n'))
  fs.writeFileSync(
    queueFile,
    JSON.stringify(
      queue.map((s, i) => ({ key: `short-${s.n}`, at: times[i] })),
      null,
      2
    )
  )
  console.log(
    queue.length
      ? `\n${queue.length} Shorts ready in ${dir}.\nUpload them in TikTok Studio, then run: npm run tiktok-queue -- --done`
      : 'Nothing to upload right now.'
  )
  if (queue.length) exec('open https://www.tiktok.com/tiktokstudio/upload && open ' + JSON.stringify(dir))
}
await mongoose.disconnect()
