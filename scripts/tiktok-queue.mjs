/**
 * TikTok won't approve our app, so Shorts go up by hand. This gets the week ready:
 *   npm run tiktok-queue                → downloads the next Shorts to ~/Desktop/tiktok-queue (in posting order, with captions.txt)
 *                                          and opens TikTok Studio's upload page
 *   npm run tiktok-queue -- --done      → after you uploaded them: marks those Shorts as posted on TikTok in the dashboard
 *   npm run tiktok-queue -- --days 14   → look further ahead (default 7)
 */
import { exec } from 'child_process'
import fs from 'fs'
import os from 'os'
import path from 'path'
import mongoose from 'mongoose'
import { mongoUri } from '../libs/mongo-uri.js'
import { shortCaption, shortSlots, tiktokQueue } from '../libs/fables/plan.js'
import FableTask from '../models/FableTask.js'

const dir = path.join(os.homedir(), 'Desktop', 'tiktok-queue')
const queueFile = path.join(dir, 'queue.json')
const days = Number(process.argv[process.argv.indexOf('--days') + 1]) || 7
const data = JSON.parse(fs.readFileSync('data/fables.json', 'utf8'))

const uri = mongoUri()
if (!uri) throw new Error('MONGODB_URI is needed to read the Shorts and mark them posted')
await mongoose.connect(uri)

if (process.argv.includes('--done')) {
  const keys = JSON.parse(fs.readFileSync(queueFile, 'utf8')).map((q) => q.key)
  for (const key of keys) {
    const t = await FableTask.findOne({ key }).lean()
    const results = [...(t?.results || []).filter((r) => r.id !== 'tiktok'), { id: 'tiktok', ok: true, url: '' }]
    await FableTask.updateOne({ key }, { $set: { results } })
  }
  console.log(`Marked ${keys.length} Shorts as posted on TikTok. The dashboard shows it now.`)
} else {
  const tasks = Object.fromEntries((await FableTask.find().lean()).map((t) => [t.key, t]))
  const fable = Object.fromEntries(data.fables.map((f) => [f.n, f]))
  const queue = tiktokQueue(data, tasks, new Date(), days)
  fs.mkdirSync(dir, { recursive: true })
  const when = (iso) => ({
    local: new Date(iso).toLocaleString(),
    et: new Date(iso).toLocaleString('en-US', { timeZone: 'America/New_York' }),
  })
  const lines = []
  for (const [i, s] of queue.entries()) {
    const t = tasks[`short-${s.n}`]
    const file = `${String(i + 1).padStart(2, '0')}-short-${s.n}.mp4`
    fs.writeFileSync(path.join(dir, file), Buffer.from(await (await fetch(t.videoUrl)).arrayBuffer()))
    // An hour after YouTube, so the long way round stays YouTube first.
    const at = when(new Date(new Date(s.publishAt).getTime() + 36e5).toISOString())
    lines.push(`${file}\nSchedule: ${at.local} (your Mac time) = ${at.et} ET\n\n${shortCaption(s, fable[s.parent])}\n`)
    console.log(`✓ ${file}  ${s.title}`)
  }
  fs.writeFileSync(path.join(dir, 'captions.txt'), lines.join('\n----------------------------------------\n\n'))
  fs.writeFileSync(
    queueFile,
    JSON.stringify(
      queue.map((s) => ({ key: `short-${s.n}` })),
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
