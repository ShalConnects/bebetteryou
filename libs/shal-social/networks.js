/** Personal-post networks and the credential fields each one needs (saved under the `shal-` prefix). */
export const NETWORKS = { linkedin: 'LinkedIn', x: 'X', facebook: 'Facebook Page' }

/** Every account to sign in to. YouTube takes no posts from other apps yet (planned for 2027), so those are copied over by hand. */
export const ACCOUNTS = { ...NETWORKS, youtube: 'YouTube' }
export const YOUTUBE_POST_URL = 'https://www.youtube.com/channel/UCNavSQBdu8aDLIDxjzhjFXQ/community?show_create_dialog=1'

export const FIELDS = {
  linkedin: [['accessToken', 'Access token'], ['memberId', 'Member ID (optional, read from the token)']],
  x: [['apiKey', 'API key'], ['apiSecret', 'API secret'], ['accessToken', 'Access token'], ['accessSecret', 'Access token secret']],
  facebook: [['accessToken', 'Page access token'], ['pageId', 'Page ID']],
}

/** Scheduled posts go out in the daily cron run: 14:00 UTC (8 pm Bangladesh) on `date` (YYYY-MM-DD). */
export const runAtFor = (date) => `${date}T14:00:00Z`

/** "LinkedIn: posted · X: Token expired": how a post went on each network. */
export const outcome = (results) =>
  Object.entries(results || {})
    .map(([net, r]) => `${ACCOUNTS[net]}: ${r.ok ? 'posted' : r.error}`)
    .join(' · ')

const day = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Dhaka' })
const LABEL = { draft: 'Draft', running: 'Posting now', done: 'Posted', failed: 'Failed' }

/** "Posted Sat 5 Dec", "Scheduled Sun 6 Dec, 8 pm", "Failed Sat 5 Dec": one wording for every list of posts. */
export const postWhen = (p) =>
  p.status === 'pending' ? `Scheduled ${day.format(new Date(p.runAt))}, 8 pm` : `${LABEL[p.status] || p.status} ${day.format(new Date(p.updatedAt || p.createdAt))}`
