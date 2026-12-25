import { connectDB } from '@/libs/mongo'
import ShalSocialPost from '@/models/ShalSocialPost'
import { getIntegration, markIntegrationOk, saveIntegration } from '@/libs/integrations/store'
import { postFacebook } from '@/libs/social/providers/facebook'
import { postLinkedIn } from '@/libs/social/providers/linkedin'
import { postX } from '@/libs/social/providers/x'
import { adapt, SEP } from './adapt'
import { resolveXKeys } from '@/libs/integrations/credentials'
import { hasXKeys } from '@/libs/social/oauth'
import { ACCOUNTS, FIELDS, NETWORKS, runAtFor } from './networks'

/** Personal accounts are saved under this prefix, apart from BeBetterYou's. */
const NS = 'shal-'
const STALE_MS = 15 * 60 * 1000
const bad = (message) => Object.assign(new Error(message), { status: 400 })

/** A post to X is a thread when the text has several parts; the link is the last one. */
async function postThread({ text }, { image, video }) {
  let first
  let prev
  const parts = text.split(SEP).map((p) => p.trim()).filter(Boolean)
  for (const [i, part] of parts.entries()) {
    try {
      const res = await postX({ caption: part, imageBuffer: i ? undefined : image, video: i ? undefined : video, ns: NS, replyTo: prev })
      prev = res.data.id
      first ||= prev
    } catch (error) {
      throw new Error(i ? `Thread stopped after ${i} of ${parts.length}: ${error.message}` : error.message)
    }
  }
  return { url: `https://x.com/i/web/status/${first}` }
}

const posters = {
  linkedin: ({ text, comment }, { image, video }) => postLinkedIn({ caption: text, imageBuffer: image, video, ns: NS, comment }),
  facebook: ({ text, comment }, { image, videoUrl }) => postFacebook({ caption: text, imageBuffer: image, videoUrl, ns: NS, comment }),
  x: postThread,
}

/** Connected = every field the network needs is saved (LinkedIn's member ID is read from its token). */
export async function accountStatus() {
  const out = {}
  for (const net of Object.keys(ACCOUNTS)) {
    const doc = await getIntegration(NS + net)
    const has = (key) => Boolean(key === 'accessToken' ? doc?.accessToken : doc?.extras?.[key])
    out[net] = {
      connected: net === 'youtube' ? Boolean(doc?.refreshToken) : FIELDS[net].every(([key]) => has(key) || (net === 'linkedin' && key === 'memberId')),
      lastError: doc?.lastError || '',
      lastOkAt: doc?.lastOkAt || null,
      // Who it is signed in as (never the tokens), when the sign-in recorded it.
      label: doc?.extras?.name || (doc?.extras?.username && `@${doc.extras.username}`) || doc?.extras?.pageName || '',
      expiresAt: doc?.extras?.expiresAt || null,
      pages: (doc?.extras?.pages || []).map(({ id, name }) => ({ id, name })),
    }
  }
  // X can also post through the main (BeBetterYou) X connection, when it is the same account.
  out.x.connected = hasXKeys(await resolveXKeys(NS))
  out.x.shared = out.x.connected && !(await getIntegration(`${NS}x`))?.accessToken
  return out
}

/**
 * A pasted Facebook token may be the person's login token instead of the Page's. Facebook answers
 * `/<page>?fields=access_token` with the Page token only for a login token, so swap it in; with no Page ID
 * given, use the only Page the login can manage.
 */
export async function facebookPage(token, pageId) {
  const FB = 'https://graph.facebook.com/v21.0'
  const get = async (path) => {
    const res = await fetch(`${FB}/${path}${path.includes('?') ? '&' : '?'}access_token=${encodeURIComponent(token)}`)
    return { ok: res.ok, data: await res.json().catch(() => ({})) }
  }
  if (!pageId) {
    const { ok, data } = await get('me/accounts?fields=id,name,access_token')
    if (!ok || !Array.isArray(data.data)) throw bad('Enter the Page ID too. Facebook would not list your Pages for that token.')
    if (data.data.length !== 1) throw bad(`That login manages ${data.data.length} Pages. Enter the Page ID of the one to post to.`)
    const [page] = data.data
    return { pageId: page.id, pageName: page.name, pageToken: page.access_token }
  }
  const { ok, data } = await get(`${pageId}?fields=id,name,access_token`)
  if (!ok) throw bad(data.error?.message || 'Facebook did not accept that token for that Page.')
  return { pageName: data.name, ...(data.access_token ? { pageToken: data.access_token } : {}) }
}

/** Saves the pasted fields (blank ones keep what is already saved). LinkedIn reads the member ID from the token. */
export async function connectAccount(net, values = {}) {
  if (!NETWORKS[net]) throw bad('Unknown network')
  const given = Object.fromEntries(FIELDS[net].map(([key]) => [key, String(values[key] || '').trim()]).filter(([, v]) => v))
  const { accessToken, ...extras } = given
  if (net === 'linkedin' && accessToken && !extras.memberId) {
    const me = await fetch('https://api.linkedin.com/v2/userinfo', { headers: { Authorization: `Bearer ${accessToken}` } })
    const info = await me.json().catch(() => ({}))
    if (!me.ok || !info.sub) throw bad('LinkedIn would not give your member ID for that token. Make sure it has the "openid profile" scope, or paste the ID.')
    extras.memberId = info.sub
  }
  let token = accessToken
  if (net === 'facebook' && accessToken) {
    const { pageToken, ...page } = await facebookPage(accessToken, extras.pageId)
    Object.assign(extras, page)
    token = pageToken || accessToken
  }
  await saveIntegration(NS + net, { accessToken: token, extras, lastError: '' })
  return accountStatus()
}

/** After a Facebook sign-in with several Pages: use the chosen one (its Page token stays on the server). */
export async function pickPage(pageId) {
  const doc = await getIntegration(`${NS}facebook`)
  const page = (doc?.extras?.pages || []).find((p) => p.id === String(pageId))
  if (!page) throw bad('That Page is not in your Facebook sign-in. Connect Facebook again.')
  await saveIntegration(`${NS}facebook`, { accessToken: page.token, extras: { ...doc.extras, pageId: page.id, pageName: page.name }, lastError: '' })
  return accountStatus()
}

const publicPost = (row) => ({
  id: String(row._id),
  text: row.text.slice(0, 140),
  networks: Object.keys(row.posts || {}),
  status: row.status,
  runAt: row.runAt,
  results: row.results || {},
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
  hasImage: Boolean(row.hasImage),
})

export async function listPosts() {
  await connectDB()
  const find = (status) => ShalSocialPost.find({ status }, { image: 0 }).sort({ createdAt: -1 }).limit(20).lean()
  const history = await ShalSocialPost.find({ status: { $ne: 'draft' } }, { image: 0 }).sort({ createdAt: -1 }).limit(20).lean()
  return [...(await find('draft')), ...history].map(publicPost)
}

/** Everything scheduled, posted or failed that history still holds (90 days), oldest first and with its whole text, for the content calendar. */
export async function calendarPosts() {
  await connectDB()
  return (await ShalSocialPost.find({ status: { $ne: 'draft' } }, { image: 0 }).sort({ runAt: 1 }).lean()).map((row) => ({ ...publicPost(row), fullText: row.text }))
}

/** Posts now, or saves for the daily 14:00 UTC run when `runAt` is given. */
/** Drafts and not-yet-run scheduled posts can be opened and changed. */
const EDITABLE = { $in: ['draft', 'pending'] }

export async function createPost({ text, posts, image, videoUrl = '', runAt, draftId }) {
  const nets = Object.keys(posts || {})
  if (!String(text || '').trim() || !nets.length) throw bad('Write something and pick a network.')
  const accounts = await accountStatus()
  for (const net of nets) {
    if (!NETWORKS[net]) throw bad('Unknown network')
    if (!accounts[net].connected) throw bad(`${NETWORKS[net]} is not connected.`)
    if (!String(posts[net]?.text || '').trim()) throw bad(`${NETWORKS[net]} text is empty.`)
  }
  checkImage(image)
  if (videoUrl && (image || !/^https:\/\/\S+\.mp4(\?\S*)?$/i.test(videoUrl))) throw bad('Video must be a public https .mp4 link, without an image.')
  const when = runAt ? new Date(runAt) : new Date()
  if (runAt && !(when > new Date())) throw bad('Pick a future date.')

  await connectDB()
  // The board can't show a post's video, so an edit keeps it unless a new image takes its place.
  const kept = draftId && !image && !videoUrl ? await ShalSocialPost.findOne({ _id: draftId, status: EDITABLE }).lean() : null
  const doc = await ShalSocialPost.create({
    text: String(text).trim(),
    posts: Object.fromEntries(nets.map((n) => [n, { text: posts[n].text, comment: posts[n].comment || '' }])),
    image: image ? image.split(',')[1] : '',
    hasImage: Boolean(image),
    videoUrl: kept?.videoUrl || videoUrl,
    runAt: when,
  })
  if (draftId) await ShalSocialPost.deleteOne({ _id: draftId, status: EDITABLE })
  return runAt ? publicPost(doc) : runPost(doc._id)
}

/**
 * One call for scripts and Claude: the same versions the board would build (adapt), scheduled for
 * `date` (YYYY-MM-DD) or posted now. `imageUrl` is fetched server-side (JPEG only); `videoUrl` (public MP4)
 * is posted as native video instead.
 */
export async function quickPost({ text, date, networks = Object.keys(NETWORKS), linkInPost = false, imageUrl, videoUrl }) {
  const versions = adapt(text, { linkInPost })
  let image
  if (imageUrl) {
    const res = await fetch(imageUrl)
    if (!res.ok) throw bad(`Image could not be loaded (${res.status}).`)
    image = `data:image/jpeg;base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`
  }
  return createPost({ text, image, videoUrl, posts: Object.fromEntries(networks.map((n) => [n, versions[n]])), runAt: date ? runAtFor(date) : null })
}

const checkImage = (image) => {
  if (image && !/^data:image\/jpeg;base64,/.test(image)) throw bad('Image must be a JPEG.')
  if (image && image.length > 3.5e6) throw bad('Image is too large.')
}

/** Saves the box as it is, to finish later. Passing `id` updates that draft. */
export async function saveDraft({ id, text, image, linkInPost }) {
  if (!String(text || '').trim()) throw bad('Write something to save.')
  checkImage(image)
  await connectDB()
  const fields = { text: String(text).trim(), image: image ? image.split(',')[1] : '', hasImage: Boolean(image), linkInPost: Boolean(linkInPost), status: 'draft', posts: {} }
  const doc = id
    ? await ShalSocialPost.findOneAndUpdate({ _id: id, status: EDITABLE }, { $set: fields }, { new: true }).lean()
    : await ShalSocialPost.create(fields)
  if (!doc) throw bad('That draft is gone.')
  return publicPost(doc)
}

export async function getDraft(id) {
  await connectDB()
  const doc = await ShalSocialPost.findOne({ _id: id, status: EDITABLE }).lean()
  if (!doc) throw bad('That post has already gone out or was removed.')
  const { posts = {}, runAt } = doc
  return { id: String(doc._id), text: doc.text, linkInPost: Boolean(doc.linkInPost), image: doc.image ? `data:image/jpeg;base64,${doc.image}` : '', posts, runAt }
}

export async function deleteDraft(id) {
  await connectDB()
  await ShalSocialPost.deleteOne({ _id: id, status: 'draft' })
}

/** Posts each network that has not succeeded yet; every result is saved as it happens, so a retry never doubles one. */
export async function runPost(id) {
  await connectDB()
  const doc = await ShalSocialPost.findOneAndUpdate(
    { _id: id, status: { $in: ['pending', 'failed'] } },
    { $set: { status: 'running' } },
    { new: true }
  ).lean()
  if (!doc) return null
  const media = {
    image: doc.image ? Buffer.from(doc.image, 'base64') : undefined,
    video: doc.videoUrl ? Buffer.from(await (await fetch(doc.videoUrl)).arrayBuffer()) : undefined,
    videoUrl: doc.videoUrl || undefined,
  }
  const results = { ...doc.results }
  for (const [net, content] of Object.entries(doc.posts)) {
    if (results[net]?.ok) continue
    try {
      const res = await posters[net](content, media)
      results[net] = { ok: true, url: res.url || '', warn: res.commentError || '' }
      await markIntegrationOk(NS + net)
    } catch (error) {
      results[net] = { ok: false, error: error.message }
      await saveIntegration(NS + net, { lastError: error.message })
    }
    await ShalSocialPost.updateOne({ _id: id }, { $set: { [`results.${net}`]: results[net] } })
  }
  const failed = Object.values(results).some((r) => !r.ok)
  const done = await ShalSocialPost.findByIdAndUpdate(id, { $set: { status: failed ? 'failed' : 'done' } }, { new: true }).lean()
  return publicPost(done)
}

export async function retryPost(id) {
  const out = await runPost(id)
  if (!out) throw bad('Nothing to retry.')
  return out
}

/** For a failed network that was posted by hand: keeps the record, ticks it (with its link, if given) and clears the error. */
export async function markPosted(id, url = '') {
  await connectDB()
  const doc = await ShalSocialPost.findOne({ _id: id, status: 'failed' }).lean()
  if (!doc) throw bad('Only a failed post can be marked as posted.')
  const results = { ...doc.results }
  for (const [net, r] of Object.entries(results)) {
    if (r.ok) continue
    results[net] = { ok: true, url: String(url || ''), warn: '', manual: true }
    await markIntegrationOk(NS + net)
  }
  return publicPost(await ShalSocialPost.findByIdAndUpdate(id, { $set: { results, status: 'done' } }, { new: true }).lean())
}

/** Ticks (or unticks) a post as shared on YouTube by hand. */
export async function markYoutube(id, ok) {
  await connectDB()
  await ShalSocialPost.updateOne({ _id: id }, ok ? { $set: { 'results.youtube': { ok: true, manual: true } } } : { $unset: { 'results.youtube': '' } })
}

/** A post still waiting for its date can be cancelled; a failed one can be removed from the list. */
export async function cancelPost(id) {
  await connectDB()
  const { deletedCount } = await ShalSocialPost.deleteOne({ _id: id, status: { $in: ['pending', 'failed'] } })
  if (!deletedCount) throw bad('That post already went out.')
}

/** Daily cron: posts whatever is due. A run cut off mid-way is marked failed for a person to check, never replayed blind. */
export async function runDuePosts(now = new Date()) {
  await connectDB()
  await ShalSocialPost.updateMany(
    { status: 'running', updatedAt: { $lt: new Date(now - STALE_MS) } },
    { $set: { status: 'failed' } }
  )
  // Housekeeping: a finished post no longer needs its image, and old history goes after 90 days.
  await ShalSocialPost.updateMany({ status: 'done', image: { $ne: '' } }, { $set: { image: '', hasImage: false } })
  await ShalSocialPost.deleteMany({ status: { $in: ['done', 'failed'] }, createdAt: { $lt: new Date(now - 90 * 864e5) } })
  const due = await ShalSocialPost.find({ status: 'pending', runAt: { $lte: now } }, { _id: 1 }).sort({ runAt: 1 }).limit(10).lean()
  const ran = []
  for (const { _id } of due) ran.push(await runPost(_id))
  return { due: due.length, ran: ran.filter(Boolean).map((p) => ({ id: p.id, status: p.status })) }
}
