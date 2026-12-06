import { getIntegration, saveIntegration } from '@/libs/integrations/store'
import { encodeQuoteShort } from '@/libs/social/quote-short'
import { isQuotePublic } from '@/libs/quote-visibility'
import { readQuotes } from '@/libs/quotes-store'

/** TikTok Login Kit + Content Posting API (Direct Post). Keys stay server-side; tokens live in Integrations. */
const API = 'https://open.tiktokapis.com/v2'
export const tiktokScopes = 'user.info.basic,video.upload,video.publish'
export const tiktokApp = () => ({ key: String(process.env.TIKTOK_CLIENT_KEY || '').trim(), secret: String(process.env.TIKTOK_CLIENT_SECRET || '').trim() })

/** `disable_auto_auth`: always show TikTok's consent screen, even when the app was approved before. */
export const tiktokAuthUrl = ({ redirectUri, state }) =>
  `https://www.tiktok.com/v2/auth/authorize/?${new URLSearchParams({ client_key: tiktokApp().key, scope: tiktokScopes, response_type: 'code', redirect_uri: redirectUri, state, disable_auto_auth: '1' })}`

async function call(path, { token, body, form, get } = {}) {
  const res = await fetch(`${API}${path}`, {
    method: get ? 'GET' : 'POST',
    signal: AbortSignal.timeout(60000),
    headers: form
      ? { 'Content-Type': 'application/x-www-form-urlencoded' }
      : { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8' },
    ...(get ? {} : { body: form ? new URLSearchParams(form) : JSON.stringify(body || {}) }),
  })
  const data = await res.json().catch(() => ({}))
  /** Keep TikTok's error code: its messages are vague, the code says what to fix. */
  const err =
    (data.error?.code && data.error.code !== 'ok' && `${data.error.code}: ${data.error.message || ''}`) ||
    data.error_description ||
    (typeof data.error === 'string' && data.error)
  if (!res.ok || err) throw new Error(`TikTok: ${err || `HTTP ${res.status}`}`)
  return data.data ?? data
}

/** Trade a sign-in code (`{ grant_type: 'authorization_code', code, redirect_uri }`) or a refresh for tokens, and store them. */
export async function saveTiktokTokens(grant) {
  const { key, secret } = tiktokApp()
  const t = await call('/oauth/token/', { form: { client_key: key, client_secret: secret, ...grant } })
  const { user } = await call('/user/info/?fields=open_id,display_name', { token: t.access_token, get: true })
  await saveIntegration('tiktok', {
    accessToken: t.access_token,
    refreshToken: t.refresh_token,
    extras: { name: user?.display_name || '', expiresAt: Date.now() + t.expires_in * 1000 },
    lastError: '',
    lastOkAt: new Date(),
  })
  return user
}

/** A live access token (they last a day), refreshed when close to expiry. */
async function tiktokToken() {
  const stored = await getIntegration('tiktok')
  if (!stored?.refreshToken) throw new Error('TikTok not connected')
  if (stored.extras?.expiresAt - Date.now() > 5 * 60000) return stored.accessToken
  await saveTiktokTokens({ grant_type: 'refresh_token', refresh_token: stored.refreshToken })
  return (await getIntegration('tiktok')).accessToken
}

/** Post screen: the account's options (name, privacy levels, allowed interactions) and the newest public cards. */
export async function tiktokScreen() {
  const [creator, quotes] = await Promise.all([call('/post/publish/creator_info/query/', { token: await tiktokToken() }), readQuotes()])
  const cards = quotes
    .filter((q) => q.text && isQuotePublic(q))
    .sort((a, b) => b.n - a.n)
    .slice(0, 12)
  return { creator, cards: cards.map(({ slug, n, src, text }) => ({ slug, n, src, text })) }
}

/**
 * Direct Post one video. Pass `video` (a Ray clip) or a card (`imageBuffer` + `quote`) to encode its Short.
 * `options` come from the post screen; automatic posts use the most public level the account allows.
 */
export async function postTiktok({ caption, imageBuffer, quote, video, aigc = false, options = {} }) {
  const token = await tiktokToken()
  const buf = video || (await encodeQuoteShort(imageBuffer, quote)).video
  const creator = await call('/post/publish/creator_info/query/', { token })
  const levels = creator.privacy_level_options || []
  const privacy = options.privacy || (levels.includes('PUBLIC_TO_EVERYONE') ? 'PUBLIC_TO_EVERYONE' : levels[0])
  const init = await call('/post/publish/video/init/', {
    token,
    body: {
      post_info: {
        title: String(caption || '').slice(0, 2200),
        privacy_level: privacy,
        disable_comment: options.comment === false || Boolean(creator.comment_disabled),
        disable_duet: options.duet === false || Boolean(creator.duet_disabled),
        disable_stitch: options.stitch === false || Boolean(creator.stitch_disabled),
        is_aigc: aigc,
        brand_organic_toggle: Boolean(options.ownBrand),
      },
      source_info: { source: 'FILE_UPLOAD', video_size: buf.length, chunk_size: buf.length, total_chunk_count: 1 },
    },
  })
  const up = await fetch(init.upload_url, {
    method: 'PUT',
    signal: AbortSignal.timeout(120000),
    headers: { 'Content-Type': 'video/mp4', 'Content-Range': `bytes 0-${buf.length - 1}/${buf.length}` },
    body: buf,
  })
  if (!up.ok) throw new Error(`TikTok upload failed (${up.status})`)
  return { url: creator.creator_username ? `https://www.tiktok.com/@${creator.creator_username}` : null, privacy }
}
