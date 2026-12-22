import SocialAuth from '../models/SocialAuth.js'

/** A fresh YouTube access token from the saved refresh token (connect to Mongo first). */
export async function accessToken() {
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
