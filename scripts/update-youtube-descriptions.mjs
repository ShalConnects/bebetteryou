/**
 * Add the "On BeBetterYou.online" links (quotes, notes, books, tees) to every video already on the channel.
 *   npm run yt-descriptions              → dry run: how many would change
 *   npm run yt-descriptions -- --apply   → update up to --max (default 150; each edit costs 50 of YouTube's 10,000 daily units)
 * Safe to run again: videos that already have the block are skipped, so run it daily until nothing is left.
 */
import mongoose from 'mongoose'
import { mongoUri } from '../libs/mongo-uri.js'
import { SITE_BLOCK_MARK, siteBlock } from '../libs/site-links.js'
import { accessToken } from './youtube-token.mjs'

const apply = process.argv.includes('--apply')
const max = Number(process.argv[process.argv.indexOf('--max') + 1]) || 150
const site = process.env.SITE_URL || 'https://bebetteryou.online'

const uri = mongoUri()
if (!uri) throw new Error('MONGODB_URI is needed to read the YouTube login')
await mongoose.connect(uri)
const token = await accessToken()
const api = async (path, init) => {
  const res = await fetch(`https://www.googleapis.com/youtube/v3/${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  })
  const json = await res.json()
  if (json.error) throw new Error(json.error.message)
  return json
}

const uploads = (await api('channels?part=contentDetails&mine=true')).items[0].contentDetails.relatedPlaylists.uploads
const ids = []
for (let page = ''; ;) {
  const list = await api(`playlistItems?part=contentDetails&maxResults=50&playlistId=${uploads}${page}`)
  ids.push(...list.items.map((i) => i.contentDetails.videoId))
  if (!list.nextPageToken) break
  page = `&pageToken=${list.nextPageToken}`
}

const videos = []
for (let i = 0; i < ids.length; i += 50)
  videos.push(...(await api(`videos?part=snippet&id=${ids.slice(i, i + 50).join(',')}`)).items)
const todo = videos.filter((v) => !v.snippet.description.includes(SITE_BLOCK_MARK))
console.log(`${videos.length} videos on the channel, ${todo.length} still need the site links.`)

for (const v of todo.slice(0, apply ? max : 3)) {
  const { title, categoryId, tags, defaultLanguage, defaultAudioLanguage } = v.snippet
  // Drop the old one-line "👉 site" pointers; the block replaces them.
  const description = `${v.snippet.description.replace(/^👉 .*\n?/gm, '').trimEnd()}\n\n${siteBlock(site)}`
  if (apply)
    await api('videos?part=snippet', {
      method: 'PUT',
      body: JSON.stringify({
        id: v.id,
        snippet: { title, description, categoryId, tags, defaultLanguage, defaultAudioLanguage },
      }),
    })
  console.log(`${apply ? '✓ updated' : '· would update'}: ${title}`)
}
if (!apply && todo.length) console.log('\nRun with --apply to update them.')
if (apply && todo.length > max) console.log(`\n${todo.length - max} left. Run again tomorrow (YouTube's daily limit).`)
await mongoose.disconnect()
