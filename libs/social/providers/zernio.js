/** Zernio posts to TikTok for us: its TikTok app is approved, ours is not. One API key, in env ZERNIO_API_KEY. */
const API = 'https://zernio.com/api/v1'
const key = () => String(process.env.ZERNIO_API_KEY || '').trim()
export const zernioReady = () => Boolean(key())

async function call(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    signal: AbortSignal.timeout(60000),
    headers: { Authorization: `Bearer ${key()}`, 'Content-Type': 'application/json' },
    ...(body && { body: JSON.stringify(body) }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(`Zernio: ${data.error || data.message || `HTTP ${res.status}`}`), { status: res.status })
  return data
}

/** The connected TikTok account: ZERNIO_TIKTOK_ACCOUNT_ID if set, else the first active one Zernio lists. */
async function tiktokAccountId() {
  const fixed = String(process.env.ZERNIO_TIKTOK_ACCOUNT_ID || '').trim()
  if (fixed) return fixed
  const data = await call('/accounts')
  const list = Array.isArray(data) ? data : data.accounts || []
  const account = list.find((a) => a.platform === 'tiktok' && a.isActive !== false)
  const id = account?._id || account?.id || account?.accountId
  if (!id) throw new Error('Zernio: no connected TikTok account. Connect it in Zernio, or set ZERNIO_TIKTOK_ACCOUNT_ID in Vercel')
  return id
}

/** Posts a public https video: at `at` (an ISO time, in the future: a past time would post at once), or now when `at` is left out. Returns Zernio's post id. */
export async function scheduleTiktok({ videoUrl, caption, at }) {
  if (!/^https:\/\//.test(videoUrl)) throw new Error('Zernio needs a public https video link')
  const { post } = await call('/posts', {
    method: 'POST',
    body: {
      content: caption,
      mediaItems: [{ type: 'video', url: videoUrl }],
      platforms: [{ platform: 'tiktok', accountId: await tiktokAccountId() }],
      tiktokSettings: {
        privacy_level: 'PUBLIC_TO_EVERYONE',
        allow_comment: true,
        allow_duet: true,
        allow_stitch: true,
        content_preview_confirmed: true,
        express_consent_given: true,
      },
      ...(at ? { scheduledFor: new Date(at).toISOString() } : { publishNow: true }),
    },
  })
  if (!post?._id) throw new Error('Zernio: no post id came back')
  return post._id
}

/** The poster the daily jobs use (Ray, quote Shorts): sends the video to TikTok right away. */
export const postTiktokVideo = async ({ caption, videoUrl }) => ({ url: null, postId: await scheduleTiktok({ videoUrl, caption: String(caption || '').slice(0, 2200) }) })

/** Cancels a scheduled post; one Zernio no longer has counts as cancelled. */
export const cancelTiktok = (postId) => call(`/posts/${encodeURIComponent(postId)}`, { method: 'DELETE' }).catch((e) => {
  if (e.status !== 404) throw e
})
