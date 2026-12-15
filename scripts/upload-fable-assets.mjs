/**
 * Copy fable videos to Vercel Blob so the daily job can cross-post them after YouTube (see libs/fables/crosspost.js).
 *   npm run fable-assets            → dry run: what would upload
 *   npm run fable-assets -- --apply → upload the ones not uploaded yet, and save their addresses on the dashboard
 * Long fables live before `crossPostFrom` are skipped (they only go to YouTube). Needs BLOB_READ_WRITE_TOKEN and MONGODB_URI.
 */
import fs from 'fs'
import path from 'path'
import mongoose from 'mongoose'
import { saveAsset } from '../libs/asset-store.js'
import { mongoUri } from '../libs/mongo-uri.js'
import FableTask from '../models/FableTask.js'

const apply = process.argv.includes('--apply')
const data = JSON.parse(fs.readFileSync('data/fables.json', 'utf8'))
if (apply && !process.env.BLOB_READ_WRITE_TOKEN)
  throw new Error('Add BLOB_READ_WRITE_TOKEN to .env.local (Vercel → Storage → Blob → .env.local)')

/** Each fable's folder (`fables/04 Golden Goose`, or its own `folder`): its video and thumbnail. */
const folder = (f) => f.folder || fs.readdirSync('fables').find((d) => d.startsWith(`${String(f.n).padStart(2, '0')} `))
const fileIn = (dir, ext) => fs.readdirSync(dir).find((f) => f.endsWith(ext))
const fableFiles = Object.fromEntries(
  data.fables.map((f) => {
    const dir = path.join('fables', folder(f))
    return [f.n, { video: path.join(dir, fileIn(dir, '.mp4')), poster: path.join(dir, fileIn(dir, 'thumbnail.png')) }]
  })
)
const jobs = [
  // Trend long videos (`series`) stay on YouTube only; their Shorts still use the thumbnail.
  ...data.fables.filter((f) => !f.series && f.liveAt >= data.crossPostFrom).map((f) => ({ key: `fable-${f.n}`, ...fableFiles[f.n] })),
  ...data.shorts.map((s) => ({
    key: `short-${s.n}`,
    video: path.join(data.shortsDir, s.file),
    poster: fableFiles[s.parent].poster,
  })),
]

await mongoose.connect(mongoUri())
const tasks = Object.fromEntries((await FableTask.find().lean()).map((t) => [t.key, t]))
for (const job of jobs.filter((j) => !tasks[j.key]?.videoUrl)) {
  const mb = (fs.statSync(job.video).size / 1e6).toFixed(0)
  if (!apply) {
    console.log(`would ${job.key} ${job.video} (${mb} MB)`)
    continue
  }
  const save = (file, type) =>
    saveAsset({ dir: 'fables', filename: `${job.key}${path.extname(file)}`, buffer: fs.readFileSync(file), contentType: type })
  const [videoUrl, posterUrl] = await Promise.all([save(job.video, 'video/mp4'), save(job.poster, 'image/png')])
  await FableTask.updateOne({ key: job.key }, { $set: { videoUrl, posterUrl } }, { upsert: true })
  console.log(`done  ${job.key} (${mb} MB) ${videoUrl}`)
}
await mongoose.disconnect()
