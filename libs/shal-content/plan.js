/** ShalConnects content calendar rules (pure, shared by the page, its form and the API). */
import { adminDay, adminDays, formatScheduleWhen, slotBadges, slotDay, slotStatus } from '@/libs/dashboard-ops'
import { runAtFor } from '@/libs/shal-social/networks'

export const STAGES = { script: 'Script', voice: 'Voice', editing: 'Editing', scheduled: 'Scheduled', live: 'Live' }
export const VIDEO_TASKS = { description: 'Description updated', comment: 'Comment pinned' }

const DAYS = 14
const MAX_DAYS = 60
/** A video this close to its date that is not scheduled yet shows up in the to-do list. */
const WARN_DAYS = 2

/** A scheduled video goes live by itself on YouTube once its time has passed. */
export const videoStage = (v, now = Date.now()) => (v.stage === 'scheduled' && v.publishAt && new Date(v.publishAt) <= now ? 'live' : v.stage)

const openTasks = (v) => Object.keys(VIDEO_TASKS).filter((k) => !v.done?.[k])

/** A video with YouTube's own `status` applied: its real stage and date, or the `problem` to look at. */
export function withYoutube(v, status) {
  if (status?.privacyStatus === 'public') return { ...v, stage: 'live' }
  if (status?.publishAt) return { ...v, stage: 'scheduled', publishAt: status.publishAt }
  return { ...v, problem: status ? `${status.privacyStatus} on YouTube, with no date set` : 'not found on YouTube' }
}

/** Posts worth writing about a video: a teaser the day before it goes live, and one with the link the day after. */
export function videoPosts(v, now = Date.now()) {
  if (!v.publishAt) return []
  const live = Date.parse(v.publishAt)
  return [
    { label: 'Write a teaser', date: adminDay(live - 864e5), text: `New video on my YouTube channel: ${v.title}\n\nIt goes live ${formatScheduleWhen(v.publishAt)} (Bangladesh time) 🎬` },
    ...(v.link ? [{ label: 'Write the launch post', date: adminDay(live + 864e5), text: `My new video is out 🎬\n\n${v.title}\n\n${v.link}` }] : []),
  ].filter((p) => new Date(runAtFor(p.date)) > now)
}

/** Badge [variant, label] for a video. */
export function videoBadge(v, now = Date.now()) {
  if (v.problem) return ['danger', 'Check YouTube']
  const stage = videoStage(v, now)
  const left = openTasks(v).length
  if (stage === 'live') return left ? ['warn', `Live · ${left} to do`] : ['default', 'Live']
  if (v.publishAt && new Date(v.publishAt) <= now) return ['danger', 'Late']
  return stage === 'scheduled' ? slotBadges.scheduled : ['muted', STAGES[stage]]
}

/** Every dated video and post as { at, day, kind, text, badge, item }, videos first. */
const contentRows = ({ videos = [], posts = [] }, now) => [
  ...videos.filter((v) => v.publishAt).map((v) => ({ at: v.publishAt, day: adminDay(v.publishAt), kind: 'video', text: v.title, badge: videoBadge(v, now), item: v })),
  ...posts.map((p) => {
    const slot = { ...p, results: Object.values(p.results || {}) } // the shared slot rules read a list, not one entry per network
    return { at: p.runAt, day: slotDay(slot, now), kind: 'post', text: p.text, badge: slotBadges[slotStatus(slot, now)], item: p }
  }),
]

/** Bangladesh day → its rows. Videos without a date are left out. */
export const contentByDay = (content, now = Date.now()) => contentRows(content, now).reduce((m, { day, ...row }) => ((m[day] ||= []).push(row), m), {})

/** What went out or failed, newest first: live videos, and posts that are done or failed. */
export const contentHistory = (content, now = Date.now()) =>
  contentRows(content, now)
    .filter(({ kind, item }) => (kind === 'video' ? videoStage(item, now) === 'live' : ['done', 'failed'].includes(item.status)))
    .sort((a, b) => new Date(b.at) - new Date(a.at))

/** The days to show: two weeks, longer when something is planned further out, plus the last two weeks when `past`. */
export function calendarDays(byDay, past, now = Date.now()) {
  const last = Object.keys(byDay).sort().at(-1)
  const ahead = adminDays(MAX_DAYS, now)
  const count = Math.max(DAYS, ahead.findIndex((d) => d.key === last) + 1)
  return [...(past ? adminDays(DAYS, now - DAYS * 864e5) : []), ...ahead.slice(0, count)]
}

/** What needs a person: failed posts, videos close to their date that are not scheduled, and live videos with open ticks. */
export function contentTodos({ videos = [], posts = [] }, now = Date.now()) {
  const soon = adminDay(now + WARN_DAYS * 864e5)
  return [
    ...posts.filter((p) => p.status === 'failed').map((p) => ({ id: p.id, when: 'Now', text: `Post failed: ${p.text}`, editor: 'post', item: p })),
    ...videos.flatMap((v) => {
      const row = (when, todo) => [{ id: v.id, when, text: `${v.title}: ${todo}`, editor: 'video', item: v }]
      if (v.problem) return row('Now', v.problem)
      const stage = videoStage(v, now)
      const left = openTasks(v)
      if (stage === 'live') return left.length ? row('Now', left.map((k) => ({ description: 'update the description', comment: 'pin the comment' })[k]).join(', ')) : []
      if (stage === 'scheduled' || !v.publishAt || adminDay(v.publishAt) > soon) return []
      return row(new Date(v.publishAt) <= now ? 'Now' : 'Soon', `still at ${STAGES[stage].toLowerCase()}, due ${formatScheduleWhen(v.publishAt)}`)
    }),
  ]
}
