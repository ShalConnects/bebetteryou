import crypto from 'crypto'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { requireAdmin } from '@/libs/auth-helpers'
import { saveIntegration } from '@/libs/integrations/store'
import { pinterestPublicOrigin as publicOrigin } from '@/libs/social/pinterest-oauth'
import { exchangeYoutubeCode, googleYoutubeAuthUrl, youtubeClient } from '@/libs/social/youtube-oauth'

/** "Connect LinkedIn / Facebook / YouTube": sign in on the network, and the token is saved for the personal (`shal-`) account. */
export const NS = 'shal-'
const COOKIE = 'shal_connect'
const FB = 'https://graph.facebook.com/v21.0'
const env = (name) => String(process.env[name] || '').trim()

export const apps = {
  linkedin: () => ({ id: env('LINKEDIN_CLIENT_ID'), secret: env('LINKEDIN_CLIENT_SECRET') }),
  facebook: () => ({ id: env('FACEBOOK_APP_ID') || env('META_APP_ID'), secret: env('FACEBOOK_APP_SECRET') || env('META_APP_SECRET') }),
  youtube: () => ({ id: youtubeClient().clientId, secret: youtubeClient().clientSecret }),
}

export const authUrl = {
  linkedin: ({ id, redirectUri, state }) =>
    `https://www.linkedin.com/oauth/v2/authorization?${new URLSearchParams({ response_type: 'code', client_id: id, redirect_uri: redirectUri, state, scope: 'openid profile w_member_social' })}`,
  // "Facebook Login for Business" apps ask for permissions through a saved configuration (config_id) instead of scope.
  facebook: ({ id, redirectUri, state }) =>
    `https://www.facebook.com/v21.0/dialog/oauth?${new URLSearchParams({
      client_id: id,
      redirect_uri: redirectUri,
      state,
      ...(env('FACEBOOK_CONFIG_ID')
        ? { config_id: env('FACEBOOK_CONFIG_ID'), response_type: 'code', override_default_response_type: 'true' }
        : { scope: 'pages_show_list,pages_read_engagement,pages_manage_posts,pages_manage_engagement' }),
    })}`,
  youtube: ({ id, ...rest }) => googleYoutubeAuthUrl({ clientId: id, ...rest, prompt: 'select_account consent' }),
}

async function get(url, init) {
  const res = await fetch(url, init)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error_description || data.error?.message || data.message || `HTTP ${res.status}`)
  return data
}

/** Trades the sign-in code for what the account needs: `{ accessToken or refreshToken, extras }`. */
export const finish = {
  async linkedin({ code, redirectUri }, { id, secret }) {
    const body = new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri, client_id: id, client_secret: secret })
    const token = await get('https://www.linkedin.com/oauth/v2/accessToken', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body })
    const me = await get('https://api.linkedin.com/v2/userinfo', { headers: { Authorization: `Bearer ${token.access_token}` } })
    return {
      accessToken: token.access_token,
      extras: { memberId: me.sub, name: me.name || '', expiresAt: new Date(Date.now() + token.expires_in * 1000).toISOString() },
    }
  },

  /** Long-lived user login → the Pages it manages, each with its own never-expiring Page token. */
  async facebook({ code, redirectUri }, { id, secret }) {
    const exchange = (params) => get(`${FB}/oauth/access_token?${new URLSearchParams({ client_id: id, client_secret: secret, ...params })}`)
    const short = await exchange({ redirect_uri: redirectUri, code })
    const long = await exchange({ grant_type: 'fb_exchange_token', fb_exchange_token: short.access_token })
    const { data = [] } = await get(`${FB}/me/accounts?${new URLSearchParams({ fields: 'id,name,access_token', limit: '50', access_token: long.access_token })}`)
    if (!data.length) throw new Error('No Facebook Pages came back. Choose your Page on the permissions screen.')
    const pages = data.map((p) => ({ id: p.id, name: p.name, token: p.access_token }))
    const only = pages.length === 1 ? pages[0] : null
    return { accessToken: only?.token || '', extras: { pages, pageId: only?.id || '', pageName: only?.name || '' } }
  },

  async youtube({ code, redirectUri }, { id, secret }) {
    const token = await exchangeYoutubeCode({ code, redirectUri, clientId: id, clientSecret: secret })
    const { items: [channel] = [] } = await get('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', { headers: { Authorization: `Bearer ${token.access_token}` } })
    if (!channel) throw new Error('That Google account has no YouTube channel.')
    return { refreshToken: token.refresh_token, extras: { channelId: channel.id, name: `${channel.snippet.title} (${channel.snippet.customUrl || channel.id})` } }
  },
}

/** YouTube returns to BeBetterYou's address too: ours starts with `?for=shal` and comes back with our prefix in `state`. */
export const isShalSignIn = (url) => url.searchParams.get('for') === 'shal' || Boolean(url.searchParams.get('state')?.startsWith(NS))

/** Both legs of the sign-in on one path: opened bare it starts, and the network returns here with `code`. */
export async function shalConnect(req, provider) {
  const origin = publicOrigin(req)
  const back = (status, why = '') =>
    NextResponse.redirect(`${origin}/dashboard/shal/post?connect=${provider}:${status}${why ? `&why=${encodeURIComponent(String(why).slice(0, 160))}` : ''}`)
  const auth = await requireAdmin()
  if (auth instanceof NextResponse) return back('signin')
  const app = apps[provider]()
  if (!app.id || !app.secret) return back('config')

  const url = new URL(req.url)
  const redirectUri = `${origin}/api/social/${provider}/callback`
  const code = url.searchParams.get('code')
  const err = url.searchParams.get('error')
  const jar = await cookies()

  if (!code && !err) {
    const state = NS + crypto.randomBytes(16).toString('hex')
    jar.set(COOKIE, JSON.stringify({ provider, state }), { httpOnly: true, sameSite: 'lax', secure: origin.startsWith('https'), path: '/', maxAge: 600 })
    return NextResponse.redirect(authUrl[provider]({ id: app.id, redirectUri, state }))
  }

  let saved = {}
  try {
    saved = JSON.parse(jar.get(COOKIE)?.value || '{}')
  } catch {
    saved = {}
  }
  jar.delete(COOKIE)
  if (err) return back('denied', url.searchParams.get('error_description') || err)
  if (saved.provider !== provider || saved.state !== url.searchParams.get('state')) return back('state')

  try {
    const account = await finish[provider]({ code, redirectUri }, app)
    await saveIntegration(NS + provider, { ...account, lastError: '', lastOkAt: new Date() })
    return back('connected')
  } catch (error) {
    return back('error', error.message)
  }
}
