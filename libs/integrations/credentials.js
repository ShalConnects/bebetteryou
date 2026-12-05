import { getIntegration } from '@/libs/integrations/store'

/** Prefer Mongo/local Integrations store, then env. */

export async function resolveInstagramKeys() {
  const stored = await getIntegration('instagram')
  return {
    token: stored?.accessToken || process.env.META_ACCESS_TOKEN || '',
    igUserId: stored?.extras?.igUserId || process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID || '',
  }
}

/** `ns` picks another credential set (e.g. 'shal-' for Sal's own accounts); those never fall back to env. */
const fromEnv = (ns, name) => (ns ? '' : process.env[name] || '')

export async function resolveFacebookKeys(ns = '') {
  const stored = await getIntegration(`${ns}facebook`)
  return {
    token: stored?.accessToken || fromEnv(ns, 'FACEBOOK_PAGE_ACCESS_TOKEN'),
    pageId: stored?.extras?.pageId || fromEnv(ns, 'FACEBOOK_PAGE_ID'),
  }
}

export async function resolveThreadsKeys() {
  const stored = await getIntegration('threads')
  return {
    token: stored?.accessToken || process.env.THREADS_ACCESS_TOKEN || '',
    userId: stored?.extras?.userId || process.env.THREADS_USER_ID || '',
  }
}

export async function resolveLinkedInKeys(ns = '') {
  const stored = await getIntegration(`${ns}linkedin`)
  return {
    token: stored?.accessToken || fromEnv(ns, 'LINKEDIN_ACCESS_TOKEN'),
    orgId: stored?.extras?.orgId || fromEnv(ns, 'LINKEDIN_ORG_ID'),
    memberId: stored?.extras?.memberId || fromEnv(ns, 'LINKEDIN_MEMBER_ID'),
  }
}

export async function resolveXKeys(ns = '') {
  const stored = await getIntegration(`${ns}x`)
  // A personal set with no X keys of its own posts through the main X connection (the same account).
  if (ns && !stored?.accessToken) return resolveXKeys()
  return {
    consumerKey: stored?.extras?.apiKey || fromEnv(ns, 'X_API_KEY'),
    consumerSecret: stored?.extras?.apiSecret || fromEnv(ns, 'X_API_SECRET'),
    token: stored?.accessToken || fromEnv(ns, 'X_ACCESS_TOKEN'),
    tokenSecret: stored?.extras?.accessSecret || fromEnv(ns, 'X_ACCESS_SECRET'),
  }
}

/**
 * Prefer Mongo OAuth tokens; refresh when the access token is dead.
 * Board id may come from Integrations extras or env.
 * Returns an empty token when auth is dead so callers fail clearly (not a cryptic API 401).
 */
export async function resolvePinterestKeys() {
  const stored = await getIntegration('pinterest')
  let token = stored?.accessToken || process.env.PINTEREST_ACCESS_TOKEN || ''
  let refreshToken = stored?.refreshToken || process.env.PINTEREST_REFRESH_TOKEN || ''
  const boardId = stored?.extras?.boardId || process.env.PINTEREST_BOARD_ID || ''

  const { probePinterestAccessToken, refreshPinterestAccessToken } = await import(
    '@/libs/social/pinterest-oauth'
  )
  if (token && (await probePinterestAccessToken(token))) {
    return { token, boardId, refreshToken }
  }

  if (refreshToken) {
    const refreshed = await refreshPinterestAccessToken(refreshToken)
    if (refreshed?.access_token) {
      token = refreshed.access_token
      if (refreshed.refresh_token) refreshToken = refreshed.refresh_token
      try {
        const { saveIntegration } = await import('@/libs/integrations/store')
        await saveIntegration('pinterest', {
          accessToken: token,
          refreshToken,
          lastError: '',
          lastOkAt: new Date(),
        })
      } catch {
        /* posting can still use the in-memory token */
      }
      return { token, boardId, refreshToken }
    }
  }

  return { token: '', boardId, refreshToken }
}

export async function resolveBlueskyKeys() {
  const stored = await getIntegration('bluesky')
  return {
    handle: stored?.extras?.handle || process.env.BLUESKY_HANDLE || '',
    password: stored?.extras?.password || process.env.BLUESKY_APP_PASSWORD || '',
    pds: (stored?.extras?.pds || process.env.BLUESKY_PDS || 'https://bsky.social').replace(/\/$/, ''),
  }
}

export async function resolveTelegramKeys() {
  const stored = await getIntegration('telegram')
  return {
    token: stored?.accessToken || process.env.TELEGRAM_BOT_TOKEN || '',
    chatId: stored?.extras?.chatId || process.env.TELEGRAM_CHAT_ID || '',
    /** Private chats that get dashboard alerts `[{ id, name }]` (added from the Trend tab); one legacy id still counts. */
    alertChats: stored?.extras?.alertChats || (stored?.extras?.alertChatId ? [{ id: stored.extras.alertChatId, name: 'Shalauddin' }] : []),
  }
}

/**
 * Map Integrations form fields → store patch.
 * @param {string} network
 * @param {Record<string, string>} fields
 */
export function fieldsToPatch(network, fields = {}) {
  const f = Object.fromEntries(
    Object.entries(fields || {}).map(([k, v]) => [k, String(v ?? '').trim()])
  )
  const extras = {}
  let accessToken
  let refreshToken

  if (network === 'instagram') {
    if (f.accessToken) accessToken = f.accessToken
    if (f.igUserId) extras.igUserId = f.igUserId
  } else if (network === 'facebook') {
    if (f.accessToken) accessToken = f.accessToken
    if (f.pageId) extras.pageId = f.pageId
  } else if (network === 'threads') {
    if (f.accessToken) accessToken = f.accessToken
    // A pasted token starts the weekly renewal clock (Threads refuses renewals under 24 h old).
    if (f.accessToken) extras.renewedAt = new Date().toISOString()
    if (f.userId) extras.userId = f.userId
  } else if (network === 'linkedin') {
    if (f.accessToken) accessToken = f.accessToken
    if (f.orgId) extras.orgId = f.orgId
    if (f.memberId) extras.memberId = f.memberId
  } else if (network === 'x') {
    if (f.accessToken) accessToken = f.accessToken
    if (f.apiKey) extras.apiKey = f.apiKey
    if (f.apiSecret) extras.apiSecret = f.apiSecret
    if (f.accessSecret) extras.accessSecret = f.accessSecret
  } else if (network === 'pinterest') {
    if (f.accessToken) accessToken = f.accessToken
    if (f.refreshToken) refreshToken = f.refreshToken
    if (f.boardId) extras.boardId = f.boardId
  } else if (network === 'bluesky') {
    if (f.handle) extras.handle = f.handle
    if (f.password) extras.password = f.password
    if (f.pds) extras.pds = f.pds
  } else if (network === 'telegram') {
    if (f.accessToken) accessToken = f.accessToken
    if (f.chatId) extras.chatId = f.chatId
  } else {
    throw new Error(`Unknown network: ${network}`)
  }

  const patch = { extras }
  if (accessToken !== undefined) patch.accessToken = accessToken
  if (refreshToken !== undefined) patch.refreshToken = refreshToken
  return patch
}
