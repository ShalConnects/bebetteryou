/**
 * Upload fable Shorts to YouTube, already scheduled (daily 6 pm ET, after their long fable is live).
 *   npm run fable-shorts              → dry run: what would upload
 *   npm run fable-shorts -- --apply   → upload up to 4 (YouTube allows ~6 uploads a day; the daily Short uses one)
 * A Short waits until its long fable's link is saved on Dashboard → Content → Fables. Run again the next day for the rest.
 *   npm run fable-shorts -- --reschedule → move already-uploaded, not-yet-live Shorts to their current slot
 */
import fs from 'fs'
import path from 'path'
import mongoose from 'mongoose'
import { mongoUri } from '../libs/mongo-uri.js'
import { shortSlots, shortDescription } from '../libs/fables/plan.js'
import FableTask from '../models/FableTask.js'
import SocialAuth from '../models/SocialAuth.js'

const apply = process.argv.includes('--apply')
const reschedule = process.argv.includes('--reschedule')
const max = Number(process.argv[process.argv.indexOf('--max') + 1]) || 4
const data = JSON.parse(fs.readFileSync('data/fables.json', 'utf8'))

async function accessToken() {
  const refresh = (await SocialAuth.findOne({ network: 'youtube' }).lean())?.refreshToken || process.env.YOUTUBE_REFRESH_TOKEN
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      client_id: process.env.YOUTUBE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.YOUTUBE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET,
      refresh_token: refresh,
      grant_type: 'refresh_token',
    }),
  })
  const json = await res.json()
  if (!json.access_token) throw new Error(`YouTube token failed: ${json.error_description || json.error}`)
  return json.access_token
}

async function upload(token, file, snippet, publishAt) {
  const video = fs.readFileSync(file)
  const start = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'X-Upload-Content-Length': String(video.length), 'X-Upload-Content-Type': 'video/mp4' },
    body: JSON.stringify({ snippet, status: { privacyStatus: 'private', publishAt, selfDeclaredMadeForKids: false } }),
  })
  if (!start.ok) throw new Error(`Upload start failed: ${await start.text()}`)
  const put = await fetch(start.headers.get('location'), { method: 'PUT', headers: { 'Content-Type': 'video/mp4' }, body: video })
  const done = await put.json()
  if (!done.id) throw new Error(`Upload failed: ${JSON.stringify(done.error || done)}`)
  return done.id
}

const uri = mongoUri()
if (!uri) throw new Error('MONGODB_URI is needed so the dashboard sees the uploads')
await mongoose.connect(uri)
const tasks = Object.fromEntries((await FableTask.find().lean()).map((t) => [t.key, t]))
const fable = Object.fromEntries(data.fables.map((f) => [f.n, f]))
const todo = shortSlots(data).filter((s) => !tasks[`short-${s.n}`]?.link && new Date(s.publishAt) > new Date())

if (reschedule) {
  const token = await accessToken()
  const api = (q, init) => fetch(`https://www.googleapis.com/youtube/v3/videos?${q}`, { ...init, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }).then((r) => r.json())
  for (const s of shortSlots(data).filter((s) => tasks[`short-${s.n}`]?.link && new Date(s.publishAt) > new Date())) {
    const id = tasks[`short-${s.n}`].link.split('/').pop()
    const status = (await api(`part=status&id=${id}`)).items?.[0]?.status
    if (!status?.publishAt || Date.parse(status.publishAt) === Date.parse(s.publishAt)) { console.log(`keep  #${s.n} ${status?.publishAt || status?.privacyStatus || 'not found'}`); continue }
    const res = await api('part=status', { method: 'PUT', body: JSON.stringify({ id, status: { privacyStatus: 'private', publishAt: s.publishAt, selfDeclaredMadeForKids: false } }) })
    console.log(res.id ? `moved #${s.n} ${status.publishAt} → ${s.publishAt}` : `fail  #${s.n} ${JSON.stringify(res.error?.message || res)}`)
  }
  await mongoose.disconnect()
  process.exit(0)
}

let left = max
const token = apply && todo.length ? await accessToken() : ''
for (const s of todo) {
  const parentLink = tasks[`fable-${s.parent}`]?.link
  const label = `#${s.n} ${s.title} → ${s.publishAt}`
  if (!parentLink) { console.log(`wait  ${label} (save fable #${s.parent} link first)`); continue }
  if (!left) { console.log(`later ${label}`); continue }
  left--
  if (!apply) { console.log(`would ${label}`); continue }
  const snippet = { title: `${s.title} #shorts`.slice(0, 100), description: shortDescription(s, fable[s.parent], parentLink, data.site), categoryId: '22', tags: [...(fable[s.parent].series ? fable[s.parent].hashtags.replace(/#/g, '').split(' ') : ['motivation', 'aesop fables']), 'shorts'] }
  const id = await upload(token, path.join(data.shortsDir, s.file), snippet, s.publishAt)
  await FableTask.updateOne({ key: `short-${s.n}` }, { $set: { link: `https://youtube.com/shorts/${id}` } }, { upsert: true })
  console.log(`done  ${label} https://youtube.com/shorts/${id}`)
}
await mongoose.disconnect()
