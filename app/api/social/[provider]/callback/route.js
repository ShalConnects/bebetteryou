import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { requireAdmin } from '@/libs/auth-helpers'
import { saveIntegration } from '@/libs/integrations/store'
import { refreshNetworkStatus } from '@/libs/social/status-cache'
import {
  exchangePinterestCode,
  pinterestApp,
  pinterestOauthCookie,
  pinterestPublicOrigin,
} from '@/libs/social/pinterest-oauth'
import {
  exchangeYoutubeCode,
  requestOrigin,
  youtubeClient,
  youtubeOauthCookie,
} from '@/libs/social/youtube-oauth'
import { saveYoutubeRefreshToken } from '@/libs/social/youtube-store'
import { xApp, xAuthFinish, xAuthStart, xOauthCookie } from '@/libs/social/x-oauth'
import { isShalSignIn, shalConnect } from '@/libs/shal-social/connect'
import { saveTiktokTokens, tiktokAuthUrl } from '@/libs/social/providers/tiktok'
import crypto from 'crypto'

/** YouTube + Pinterest + X OAuth return — same public paths as before (`/api/social/youtube|pinterest|x/callback`); LinkedIn, Facebook and personal YouTube sign-in for the Post page. */
export async function GET(req, { params }) {
  const { provider } = await params
  if (provider === 'youtube') return isShalSignIn(new URL(req.url)) ? shalConnect(req, provider) : youtubeCallback(req)
  if (provider === 'pinterest') return pinterestCallback(req)
  if (provider === 'x') return xCallback(req)
  if (provider === 'tiktok') return tiktokCallback(req)
  if (provider === 'linkedin' || provider === 'facebook') return shalConnect(req, provider)
  return NextResponse.json({ error: 'Unknown provider' }, { status: 404 })
}

async function youtubeCallback(req) {
  const origin = requestOrigin(req)
  const dashboard = `${origin}/dashboard/integrations`
  const auth = await requireAdmin()
  if (auth instanceof NextResponse) {
    return NextResponse.redirect(`${dashboard}?youtube=signin`)
  }

  const url = new URL(req.url)
  const err = url.searchParams.get('error')
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  const jar = await cookies()
  let saved = {}
  try {
    saved = JSON.parse(jar.get(youtubeOauthCookie)?.value || '{}')
  } catch {
    saved = {}
  }
  jar.delete(youtubeOauthCookie)

  if (err) return NextResponse.redirect(`${dashboard}?youtube=${encodeURIComponent(err)}`)
  if (!code || !state || state !== saved.state || !saved.redirectUri) {
    return NextResponse.redirect(`${dashboard}?youtube=state`)
  }

  try {
    const { clientId, clientSecret } = youtubeClient()
    const tokens = await exchangeYoutubeCode({
      code,
      redirectUri: saved.redirectUri,
      clientId,
      clientSecret,
    })
    await saveYoutubeRefreshToken(tokens.refresh_token)
    refreshNetworkStatus()
    return NextResponse.redirect(`${dashboard}?youtube=connected`)
  } catch {
    return NextResponse.redirect(`${dashboard}?youtube=token`)
  }
}

async function pinterestCallback(req) {
  const origin = pinterestPublicOrigin(req)
  const dashboard = `${origin}/dashboard/integrations`
  const auth = await requireAdmin()
  if (auth instanceof NextResponse) {
    return NextResponse.redirect(`${dashboard}?pinterest=signin`)
  }

  const url = new URL(req.url)
  const err = url.searchParams.get('error')
  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')
  const jar = await cookies()
  let saved = {}
  try {
    saved = JSON.parse(jar.get(pinterestOauthCookie)?.value || '{}')
  } catch {
    saved = {}
  }
  jar.delete(pinterestOauthCookie)

  if (err) return NextResponse.redirect(`${dashboard}?pinterest=${encodeURIComponent(err)}`)
  if (!code || !state || state !== saved.state || !saved.redirectUri) {
    return NextResponse.redirect(`${dashboard}?pinterest=state`)
  }

  try {
    const { appId, appSecret } = pinterestApp()
    const tokens = await exchangePinterestCode({
      code,
      redirectUri: saved.redirectUri,
      appId,
      appSecret,
    })
    await saveIntegration('pinterest', {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token || '',
      lastError: '',
      lastOkAt: new Date(),
    })
    refreshNetworkStatus()
    return NextResponse.redirect(`${dashboard}?pinterest=connected`)
  } catch {
    return NextResponse.redirect(`${dashboard}?pinterest=token`)
  }
}

/**
 * X: opened bare it starts the sign-in (no extra Vercel function); X then returns here with the verifier.
 * `?for=shal` signs in Sal's personal account for the Post page; the cookie carries that through X's redirect.
 */
async function xCallback(req) {
  const origin = pinterestPublicOrigin(req)
  const url = new URL(req.url)
  const token = url.searchParams.get('oauth_token')
  const verifier = url.searchParams.get('oauth_verifier')
  const jar = await cookies()
  let saved = {}
  try {
    saved = JSON.parse(jar.get(xOauthCookie)?.value || '{}')
  } catch {
    saved = {}
  }
  const ns = !token || !verifier ? (url.searchParams.get('for') === 'shal' ? 'shal-' : '') : saved.ns || ''
  const done = (status, why = '') =>
    NextResponse.redirect(
      ns
        ? `${origin}/dashboard/shal/post?connect=x:${status}${why ? `&why=${encodeURIComponent(why.slice(0, 160))}` : ''}`
        : `${origin}/dashboard/integrations?x=${encodeURIComponent(why || status)}`
    )
  const auth = await requireAdmin()
  if (auth instanceof NextResponse) return done('signin')

  if (url.searchParams.get('denied')) {
    jar.delete(xOauthCookie)
    return done('denied')
  }
  try {
    if (!token || !verifier) {
      const start = await xAuthStart(`${origin}/api/social/x/callback`)
      jar.set(xOauthCookie, JSON.stringify({ token: start.token, secret: start.secret, ns }), {
        httpOnly: true,
        sameSite: 'lax',
        secure: origin.startsWith('https'),
        path: '/',
        maxAge: 600,
      })
      return NextResponse.redirect(start.url)
    }
    jar.delete(xOauthCookie)
    if (saved.token !== token) return done('state')
    const { accessToken, accessSecret, username } = await xAuthFinish({ token, secret: saved.secret, verifier })
    const keys = ns ? { apiKey: xApp().consumerKey, apiSecret: xApp().consumerSecret } : {}
    await saveIntegration(`${ns}x`, { accessToken, extras: { ...keys, accessSecret, username }, lastError: '', lastOkAt: new Date() })
    refreshNetworkStatus()
    return done('connected')
  } catch (err) {
    return done('error', err.message || 'error')
  }
}

/** TikTok: opened bare it starts sign-in (state in a short cookie); TikTok returns here with the code. */
async function tiktokCallback(req) {
  const origin = pinterestPublicOrigin(req)
  const redirectUri = `${origin}/api/social/tiktok/callback`
  const done = (status) => NextResponse.redirect(`${origin}/dashboard/integrations?tiktok=${encodeURIComponent(status)}`)
  if ((await requireAdmin()) instanceof NextResponse) return done('signin')
  const url = new URL(req.url)
  const jar = await cookies()
  const code = url.searchParams.get('code')
  if (!code && !url.searchParams.get('error')) {
    const state = crypto.randomBytes(16).toString('hex')
    jar.set('bby_tt_oauth', state, { httpOnly: true, sameSite: 'lax', secure: origin.startsWith('https'), path: '/', maxAge: 600 })
    return NextResponse.redirect(tiktokAuthUrl({ redirectUri, state }))
  }
  const state = jar.get('bby_tt_oauth')?.value
  jar.delete('bby_tt_oauth')
  if (!code) return done(url.searchParams.get('error_description') || url.searchParams.get('error'))
  if (!state || state !== url.searchParams.get('state')) return done('state')
  try {
    await saveTiktokTokens({ grant_type: 'authorization_code', code, redirect_uri: redirectUri })
    refreshNetworkStatus()
    return done('connected')
  } catch (err) {
    return done(err.message || 'token')
  }
}
