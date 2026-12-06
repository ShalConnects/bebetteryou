/**
 * Plain-English fixes for social posting errors, matched by words in the error (no AI).
 * Each network: `rules` checked in order, then `generic` when nothing matches.
 */

const reconnect = (name, account) => [
  `On this page, press Reconnect ${name}.`,
  `Sign in with ${account} and allow every permission it asks for.`,
  'Then retry the failed post from Schedules → Needs fixing.',
]
const retry = ['Retry the post from Schedules → Needs fixing.', 'If it fails the same way twice, send the error to Claude.']
/** Instagram and Facebook use a pasted Meta token (no Connect button). */
const newMetaToken = (field) => [
  'Open developers.facebook.com/tools/explorer, pick your app, then Get Token → Get Page Access Token for BeBetterYou.',
  'Tick pages_manage_posts, pages_read_engagement, instagram_basic and instagram_content_publish.',
  'Open the token in the Access Token Debugger (developers.facebook.com/tools/debug/accesstoken) and press Extend so it lasts.',
  `Paste it into the ${field} field on this page and Save.`,
  'Then retry the failed post from Schedules → Needs fixing.',
]
const metaField = { Instagram: 'Meta access token', Facebook: 'Page access token', Threads: 'Threads access token' }
const meta = (name) => [
  { match: /expired|session|validating access token|\b190\b|OAuthException|password/i, cause: 'Login expired (or the Facebook password changed)', steps: newMetaToken(metaField[name]) },
  { match: /permission|\(#10\)|\(#200\)|not authori[sz]ed|requires/i, cause: 'The token is missing a permission', steps: newMetaToken(metaField[name]) },
  { match: /public (image|media) url|localhost/i, cause: 'The site address is not public', steps: ['In Vercel, set SITE_URL to https://www.bebetteryou.online and redeploy.', ...retry] },
  { match: /rate|limit|too many|\(#4\)|\(#32\)/i, cause: 'Posting limit reached for now', steps: ['Wait an hour; Meta lifts it on its own.', ...retry] },
  { match: /processing|not ready|in_progress|timed out|timeout/i, cause: 'The video was still processing', steps: ['Wait 5 minutes.', ...retry] },
  { match: /aspect|ratio|format|media/i, cause: 'The image or video format was rejected', steps: retry },
]

export const socialFixes = {
  instagram: { rules: meta('Instagram'), generic: newMetaToken(metaField.Instagram) },
  facebook: { rules: meta('Facebook'), generic: newMetaToken(metaField.Facebook) },
  threads: {
    rules: [
      {
        match: /renewal|expired|session|validating access token|\b190\b|OAuthException|invalid.*token/i,
        cause: 'Threads token expired (it lasts 60 days; renewal failed)',
        steps: [
          'Open developers.facebook.com → My Apps → your app → Use cases → Threads → Settings.',
          'Generate a new access token for the BeBetterYou Threads account.',
          'Paste it into the Threads token field on this page and Save.',
          ...retry,
        ],
      },
      ...meta('Threads').slice(1),
    ],
    generic: ['Check the Threads token field on this page is filled and saved.', ...retry],
  },
  youtube: {
    rules: [
      { match: /invalid_grant|revoked|expired|unauthori[sz]ed|401/i, cause: 'YouTube access was withdrawn or expired', steps: reconnect('YouTube', 'the Google account that owns the BeBetterYou channel') },
      { match: /quota|uploadLimitExceeded|limit/i, cause: 'YouTube daily upload limit reached', steps: ['Nothing to do: the limit resets at midnight US Pacific (2 pm Bangladesh).', ...retry] },
      { match: /forbidden|insufficient|403/i, cause: 'Missing YouTube permission', steps: reconnect('YouTube', 'the channel owner account, ticking every box') },
    ],
    generic: reconnect('YouTube', 'the Google account that owns the BeBetterYou channel'),
  },
  x: {
    rules: [
      { match: /credit|402|payment|billing/i, cause: 'X API credits ran out', steps: ['Open console.x.com → Billing and add credit.', ...retry] },
      { match: /oauth1-permissions|not permitted|read-only|403/i, cause: 'X app is set to read-only', steps: ['In console.x.com → your app → User authentication settings, set permissions to Read and write.', 'Then press Reconnect X on this page and sign in as @BeBetterYou3.', ...retry] },
      { match: /duplicate/i, cause: 'X refuses the exact same text twice', steps: ['Nothing to fix; this post can be skipped.'] },
      { match: /401|unauthori[sz]ed|expired|invalid.*token/i, cause: 'X sign-in expired', steps: reconnect('X', '@BeBetterYou3') },
    ],
    generic: reconnect('X', '@BeBetterYou3'),
  },
  linkedin: {
    rules: [
      { match: /expired|401|invalid_token|revoked/i, cause: 'LinkedIn token expired (they last 60 days)', steps: ['Get a new access token from linkedin.com/developers → your app → Auth.', 'Paste it into the LinkedIn token field on this page and Save.', ...retry] },
      { match: /403|access_denied|permission/i, cause: 'Missing LinkedIn permission', steps: ['Make the new token with the account that is admin of the BeBetterYou page, with w_organization_social (or w_member_social).', ...retry] },
    ],
    generic: ['Check the LinkedIn token and org id fields on this page.', ...retry],
  },
  tiktok: {
    rules: [
      { match: /private_account|unaudited/i, cause: 'TikTok only allows posting to a private account until the app is approved', steps: ['In the TikTok app: Profile → ☰ → Settings and privacy → Privacy → turn on Private account.', 'Post again; switch it back to public once TikTok approves the app.'] },
      { match: /access_token|expired|scope|unauthori[sz]ed|not connected/i, cause: 'TikTok sign-in expired', steps: reconnect('TikTok', 'the BeBetterYou TikTok account') },
      { match: /spam|frequency|limit|cap/i, cause: 'TikTok posting limit reached for today', steps: ['Wait until tomorrow; TikTok lifts it on its own.', ...retry] },
    ],
    generic: reconnect('TikTok', 'the BeBetterYou TikTok account'),
  },
  pinterest: {
    rules: [
      { match: /401|expired|invalid.*token|unauthori[sz]ed/i, cause: 'Pinterest sign-in expired', steps: reconnect('Pinterest', 'the BeBetterYou Pinterest account') },
      { match: /board/i, cause: 'Board not found', steps: ['Check the board id on this page matches a board on the BeBetterYou account, and Save.', ...retry] },
      { match: /video/i, cause: 'Pinterest rejected the video', steps: ['Video pins need video access on the Pinterest app; image pins still work.', ...retry] },
    ],
    generic: reconnect('Pinterest', 'the BeBetterYou Pinterest account'),
  },
  bluesky: {
    rules: [
      { match: /identifier or password|authentication|401|expired|invalid/i, cause: 'Bluesky app password no longer works', steps: ['On bsky.app → Settings → Privacy and security → App passwords, add a new one.', 'Paste it into the Bluesky password field on this page and Save.', ...retry] },
      { match: /rate|limit/i, cause: 'Bluesky posting limit', steps: ['Wait an hour.', ...retry] },
    ],
    generic: ['Check the Bluesky handle and app password fields on this page.', ...retry],
  },
  telegram: {
    rules: [
      { match: /chat not found|not a member|kicked|not enough rights|forbidden|403/i, cause: 'The bot is no longer an admin of the channel', steps: ['In Telegram, open the channel → Administrators → Add admin → @BeBetterYouBot, allow Post messages.', ...retry] },
      { match: /unauthori[sz]ed|401|token/i, cause: 'Bot token changed', steps: ['In @BotFather send /token, pick @BeBetterYouBot, copy the token.', 'Paste it into the Telegram bot token field on this page and Save.', ...retry] },
    ],
    generic: ['Check the bot token and channel id fields on this page.', ...retry],
  },
}

/** Errors that are the network's fault, not ours: posting retries these once by itself. */
export const transientError =
  /fetch failed|timed? ?out|timeout|ECONNRESET|ETIMEDOUT|EAI_AGAIN|socket hang up|network error|\b50[0234]\b|bad gateway|service unavailable|internal server error|temporarily|try again later/i

const transientFix = {
  cause: 'Temporary network problem (nothing to change)',
  steps: ['Press Retry; it almost always goes through.', 'New posts already retry this once by themselves.', 'If it fails the same way again tomorrow, send the error to Claude.'],
}

/** `{ cause, steps }` for a network's error, or null when there is no error. */
export function socialFix(network, error) {
  if (!error) return null
  if (transientError.test(error)) return transientFix
  const fixes = socialFixes[network]
  if (!fixes) return { cause: 'Posting failed', steps: retry }
  return fixes.rules.find((r) => r.match.test(error)) || { cause: 'Posting failed', steps: fixes.generic }
}
