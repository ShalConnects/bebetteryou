import { getIntegration } from '@/libs/integrations/store'
import { youtubeClient } from '@/libs/social/youtube-oauth'
import { resolveYoutubeRefreshToken } from '@/libs/social/youtube-store'

/** Sign-in and reads only. Pages import this, not `./youtube`: that one carries ffmpeg (90 MB) and can cost a 13th function (Hobby allows 12). */
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
export const API = 'https://www.googleapis.com/youtube/v3'

/** `ns` ('shal-') reads the personal channel's login instead of BeBetterYou's. */
export async function youtubeKeys(ns = '') {
  const { clientId, clientSecret } = youtubeClient()
  return {
    clientId,
    clientSecret,
    refreshToken: ns ? (await getIntegration(`${ns}youtube`))?.refreshToken : await resolveYoutubeRefreshToken(),
  }
}

export function hasYoutubeKeys(keys) {
  return Boolean(keys?.clientId && keys?.clientSecret && keys?.refreshToken)
}

/** Signed GET against the Data API. */
export async function youtubeGet(path, params, ns) {
  const keys = await youtubeKeys(ns)
  if (!hasYoutubeKeys(keys)) throw new Error('YouTube not connected')
  const res = await fetch(`${API}/${path}?${new URLSearchParams(params)}`, {
    headers: { Authorization: `Bearer ${await accessToken(keys)}` },
  })
  if (!res.ok) throw new Error(await youtubeError(res))
  return res.json()
}

export async function accessToken(keys) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: keys.clientId,
      client_secret: keys.clientSecret,
      refresh_token: keys.refreshToken,
      grant_type: 'refresh_token',
    }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || 'YouTube token refresh failed')
  }
  return data.access_token
}

export async function youtubeError(res) {
  const data = await res.json().catch(() => ({}))
  return data.error?.message || data.error?.errors?.[0]?.message || `YouTube upload failed (${res.status})`
}
