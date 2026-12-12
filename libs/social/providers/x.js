import { resolveXKeys } from '@/libs/integrations/credentials'
import { hasXKeys, oauth1Header } from '../oauth'

function trimCaption(text, max = 280) {
  const s = String(text || '').trim()
  if (s.length <= max) return s
  return `${s.slice(0, max - 1)}…`
}

/** v2 media upload (v1.1 was retired). JSON body, so only the oauth_* fields are signed. */
async function uploadMedia(buffer, keys) {
  const url = 'https://api.x.com/2/media/upload'
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: oauth1Header('POST', url, {}, keys), 'Content-Type': 'application/json' },
    body: JSON.stringify({ media: buffer.toString('base64'), media_category: 'tweet_image' }),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || !json.data?.id) throw new Error(json.detail || json.title || json.errors?.[0]?.message || 'X media upload failed')
  return json.data.id
}

const CHUNK = 4 * 1024 * 1024

/** v2 chunked video upload: initialize, append 4 MB parts, finalize, then wait until X has processed it. */
async function uploadVideo(buffer, keys) {
  const base = 'https://api.x.com/2/media/upload'
  const call = async (url, init = {}, params = {}) => {
    const q = new URLSearchParams(params).toString()
    const res = await fetch(q ? `${url}?${q}` : url, {
      ...init,
      headers: { ...init.headers, Authorization: oauth1Header(init.method || 'GET', url, params, keys) },
    })
    const json = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(json.detail || json.title || json.errors?.[0]?.message || 'X video upload failed')
    return json.data || {}
  }
  const json = (body) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const { id } = await call(
    `${base}/initialize`,
    json({ media_type: 'video/mp4', total_bytes: buffer.length, media_category: 'tweet_video' })
  )
  for (let i = 0; i * CHUNK < buffer.length; i++) {
    const form = new FormData()
    form.append('segment_index', String(i))
    form.append('media', new Blob([buffer.subarray(i * CHUNK, (i + 1) * CHUNK)]))
    await call(`${base}/${id}/append`, { method: 'POST', body: form })
  }
  let info = (await call(`${base}/${id}/finalize`, { method: 'POST' })).processing_info
  while (info && !['succeeded', 'failed'].includes(info.state)) {
    await new Promise((r) => setTimeout(r, (info.check_after_secs || 3) * 1000))
    info = (await call(base, {}, { command: 'STATUS', media_id: id })).processing_info
  }
  if (info?.state === 'failed') throw new Error(info.error?.message || 'X could not process the video')
  return id
}

async function createTweet(text, mediaId, keys, replyTo) {
  const url = 'https://api.x.com/2/tweets'
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: oauth1Header('POST', url, {}, keys),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text,
      ...(mediaId && { media: { media_ids: [mediaId] } }),
      ...(replyTo && { reply: { in_reply_to_tweet_id: replyTo } }),
    }),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(json.detail || json.title || json.errors?.[0]?.message || 'X post failed')
  return json
}

/**
 * X/Twitter: upload a JPEG (or an MP4 `video`) + tweet (OAuth 1.0a user context). With `ns` (personal
 * accounts) the media is optional, and `replyTo` chains tweets into a thread.
 */
export async function postX({ caption, imageBuffer, video, ns, replyTo }) {
  if (!imageBuffer?.length && !video?.length && !ns) throw new Error('Image file missing')
  const keys = await resolveXKeys(ns)
  if (!hasXKeys(keys)) throw new Error('X API keys not configured')

  const mediaId = video?.length
    ? await uploadVideo(video, keys)
    : imageBuffer?.length
      ? await uploadMedia(imageBuffer, keys)
      : null
  return createTweet(trimCaption(caption), mediaId, keys, replyTo)
}
