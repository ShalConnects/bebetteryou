/**
 * Fables plan: pure functions over data/fables.json (no '@/' imports, so scripts can use it too).
 * Long fables are already scheduled in YouTube Studio; this only works out status, copy text and Short slots.
 */
import { tiktokTags } from '../../config/social.js'
import { siteBlock } from '../site-links.js'

/** Fable Shorts go out daily at 23:00 UTC (6 pm US Eastern), never before their long video is live. */
const SHORT_DAYS = [0, 1, 2, 3, 4, 5, 6]
const SHORT_HOUR_UTC = 23
const SHORT_GAP_MS = 12 * 3_600_000

export const isLive = (iso, now = new Date()) => new Date(iso) <= now

/** A fable's label: "#3", or its series name ("Trend 1") for a long video that isn't a fable. */
export const fableTag = (fable) => fable.series || `#${fable.n}`

/** Go-live checklist, and a fable's badge [variant, label] from it. */
export const FABLE_LABELS = { comment: 'Pin comment', description: 'Update description', srt: 'Upload .srt', playlist: 'Add to playlist' }
export const FABLE_TASKS = Object.keys(FABLE_LABELS)
export function fableStatus(fable, task, now = new Date()) {
  const left = FABLE_TASKS.filter((k) => !task?.done?.[k]).length
  return !isLive(fable.liveAt, now) ? ['muted', 'Scheduled'] : left ? ['warn', `Live · ${left} to do`] : ['default', 'Done']
}

/** Cross-post networks: a long fable goes to the first list, a Short to the second (see crosspost.js). */
export const LONG_NETWORKS = ['facebook', 'linkedin']
export const SHORT_NETWORKS = ['instagram', 'facebook', 'threads', 'pinterest', 'tiktok', 'x', 'bluesky']

/** Where a video row goes: YouTube, then its cross-post networks once live (TikTok shows once it has posted). */
export const destinations = (kind, live) => ['youtube', ...(live ? (kind === 'short' ? SHORT_NETWORKS.filter((n) => n !== 'tiktok') : LONG_NETWORKS) : [])]

/** A row's saved YouTube link plus its cross-post results, as the "Shared on" strip wants them. */
export const taskResults = (task) => [...(task?.link ? [{ id: 'youtube', ok: true, url: task.link }] : []), ...(task?.results || [])]

/** A post still waiting: set for a later time, or a TikTok mark saved with no time (by-hand uploads are only ever scheduled). */
export const isScheduled = (r, now = new Date()) => r.ok && (r.at ? new Date(r.at) > now : r.id === 'tiktok')

/** Networks a fable video or Short has reached (after YouTube). A post set for later counts once that time has passed. */
export const sharedOn = (task, now = new Date()) => (task?.results || []).filter((r) => r.ok && !isScheduled(r, now)).map((r) => r.id)

/** A fable Short's badge: not on YouTube yet, scheduled there, live, or live and shared elsewhere too. */
export function shortStatus(short, task, now = new Date()) {
  if (!task?.link) return ['warn', 'Not uploaded']
  if (!isLive(short.publishAt, now)) return ['muted', 'Scheduled']
  const on = sharedOn(task, now).length
  return ['default', on ? `Live · shared on ${on}` : 'Live']
}

/** A long fable's badge for the other networks: file not copied yet, ready, or shared. */
export function shareStatus(task) {
  const on = sharedOn(task).length
  return on ? ['default', `Shared on ${on}`] : task?.videoUrl ? ['muted', 'Ready to share'] : ['warn', 'File missing']
}

/** Each Short gets the first free slot after its parent fable is live; one with its own `at` time keeps it. Oldest first. */
export function shortSlots(data) {
  const parentAt = Object.fromEntries(data.fables.map((f) => [f.n, new Date(f.liveAt).getTime()]))
  const taken = new Set(data.shorts.filter((s) => s.at).map((s) => Date.parse(s.at)))
  const slotted = data.shorts
    .filter((s) => !s.at)
    .sort((a, b) => parentAt[a.parent] - parentAt[b.parent] || a.n - b.n)
    .map((s) => {
      const d = new Date(Math.max(parentAt[s.parent] + SHORT_GAP_MS, Date.parse(data.shortsFrom)))
      d.setUTCHours(SHORT_HOUR_UTC, 0, 0, 0)
      while (!SHORT_DAYS.includes(d.getUTCDay()) || taken.has(d.getTime()) || d.getTime() < parentAt[s.parent] + SHORT_GAP_MS) {
        d.setUTCDate(d.getUTCDate() + 1)
      }
      taken.add(d.getTime())
      return { ...s, publishAt: d.toISOString() }
    })
  const timed = data.shorts.filter((s) => s.at).map((s) => ({ ...s, publishAt: s.at }))
  return [...slotted, ...timed].sort((a, b) => new Date(a.publishAt) - new Date(b.publishAt))
}

/** Full description for a fable: its text, chapters, links to the other fables already live, then the site. */
export function fableDescription(fable, data, links = {}, now = new Date()) {
  const more = data.fables
    .filter((f) => !f.series && f.n !== fable.n && links[f.n] && isLive(f.liveAt, now))
    .map((f) => `${f.emoji} Fable #${f.n} – ${f.name}: ${links[f.n]}`)
  return [
    fable.body,
    fable.chapters ? `Chapters:\n${fable.chapters.join('\n')}` : '',
    more.length ? `More BeBetterYou fables:\n${more.join('\n')}` : '',
    `🔔 Subscribe for the next ${fable.series ? 'story' : 'BeBetterYou fable'}.`,
    siteBlock(data.site),
    fable.hashtags,
  ]
    .filter(Boolean)
    .join('\n\n')
}

/** Description for a fable Short: hook line and a link to the full story. */
/** A fable Short's caption on the other networks: stands on its own, no YouTube mention (it costs reach there). */
export const shortCaption = (short, fable, tag = '#shorts') =>
  `${short.title}\n\nFrom ${fable.name}, ${fable.series ? 'a short animated story' : 'an Aesop fable retold for adults'}.\n\n${fable.hashtags} ${tag}`

/** First comment on a live fable Short: the full story it comes from. */
export const shortComment = (fable, link, site) => `▶ Watch the full story: ${fable.name}\n${link}\n\n👉 ${site}`

/** A Short that comes out before its full story names the day instead of a link nobody can open yet. */
const fullStory = (short, fable, link) =>
  short.publishAt < fable.liveAt
    ? `▶ Full story on this channel from ${new Date(fable.liveAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })}: ${fable.name}`
    : `▶ Full story: ${fable.name} — ${link}`

export const shortDescription = (short, fable, link, site) =>
  `${short.title}\n\n${fullStory(short, fable, link)}\n\n${siteBlock(site)}\n\n${fable.series ? `${fable.hashtags} #shorts` : '#shorts #motivation #aesopsfables'}`

/** The next `max` Shorts for the by-hand TikTok upload, oldest first: on YouTube, file ready, not yet marked posted on TikTok. */
export const tiktokQueue = (data, tasks, max = 7) =>
  shortSlots(data)
    .filter((s) => {
      const t = tasks[`short-${s.n}`]
      return t?.link && t.videoUrl && !(t.results || []).some((r) => r.id === 'tiktok' && r.ok)
    })
    .slice(0, max)

/** When the last Short already marked on TikTok is set for (ms), or 0 if none has a time. */
export const tiktokAfter = (tasks) =>
  Math.max(0, ...Object.values(tasks).flatMap((t) => (t.results || []).filter((r) => r.id === 'tiktok' && r.ok && r.at).map((r) => Date.parse(r.at))))

/** One TikTok post a day, at the Short's YouTube time plus an hour; a time already past, or on or before a day already taken (`after`), moves to the next day that is free. */
export function tiktokSlots(shorts, now = new Date(), after = 0) {
  let free = Math.max(now.getTime() + 36e5, after && after + 864e5)
  return shorts.map((s) => {
    let at = new Date(s.publishAt).getTime() + 36e5
    if (at < free) at += Math.ceil((free - at) / 864e5) * 864e5
    free = at + 864e5
    return new Date(at).toISOString()
  })
}

/** A task's results with its TikTok mark set to a scheduled time `at` (and the Zernio `postId` when it posts itself), or cleared when `at` is empty. */
export const withTiktok = (results = [], at, postId = '') => [
  ...results.filter((r) => r.id !== 'tiktok'),
  ...(at ? [{ id: 'tiktok', ok: true, url: '', at, ...(postId && { postId }) }] : []),
]

/** The TikTok panel's rows: Shorts already marked, then the next ones to schedule with their suggested times. */
export function tiktokBoard(data, tasks, max = 7, now = new Date()) {
  const fable = Object.fromEntries(data.fables.map((f) => [f.n, f]))
  const row = (s, at, marked) => ({
    key: `short-${s.n}`,
    n: s.n,
    title: s.title,
    at,
    marked,
    videoUrl: tasks[`short-${s.n}`]?.videoUrl || '',
    caption: shortCaption(s, fable[s.parent], tiktokTags),
  })
  const queue = tiktokQueue(data, tasks, max)
  const times = tiktokSlots(queue, now, tiktokAfter(tasks))
  const marked = shortSlots(data).flatMap((s) => {
    const r = (tasks[`short-${s.n}`]?.results || []).find((x) => x.id === 'tiktok' && x.ok)
    return r ? [row(s, r.at, true)] : []
  })
  return [...marked, ...queue.map((s, i) => row(s, times[i], false))]
}

/** Fable Shorts not uploaded yet whose slot is still ahead. */
export const shortsToUpload = (data, tasks, now = new Date()) =>
  shortSlots(data).filter((s) => !tasks[`short-${s.n}`]?.link && new Date(s.publishAt) > now)

/** Today-page items: live fables with unticked tasks, and fable Shorts still to upload (red when one is due within 2 days). */
export function fableAlerts(data, tasks, now = new Date()) {
  const href = '/dashboard/quotes?section=schedules'
  const todo = shortsToUpload(data, tasks, now)
  const soon = todo.some((s) => new Date(s.publishAt) - now < 2 * 864e5)
  return [
    ...data.fables
      .filter((f) => fableStatus(f, tasks[`fable-${f.n}`], now)[0] === 'warn')
      .map((f) => ({ variant: 'warn', label: 'Fables', text: `${fableTag(f)} ${f.name} is live: pin comment, description, .srt, playlist`, href })),
    ...(todo.length
      ? [{ variant: soon ? 'danger' : 'warn', label: 'Shorts', text: `${todo.length} fable Shorts still to upload: run npm run fable-shorts -- --apply (4 a day)`, href }]
      : []),
  ]
}
