/** Rows the content calendar shows under each day's quote card (pure, shared by page and calendar). */
import { ray } from '@/config/ray'
import { trends } from '@/config/trends'
import { ytTrends } from '@/config/yt-trends'
import { adminDay, openTrendDraft, rayBadges, trendBadges, trendStatus } from '@/libs/dashboard-ops'
import { FABLE_LABELS, FABLE_TASKS, fableAlerts, fableStatus, fableTag, sharedOn, shortStatus } from '@/libs/fables/plan'
import { whoWinsStatus } from '@/libs/fables/whowins'
import { chatDue, chatName, uploadKit } from '@/libs/yt-trends/plan'

/** " · also on facebook, linkedin" once a fable video has been cross-posted. */
const shared = (task) => {
  const on = sharedOn(task)
  return on.length ? ` · also on ${on.join(', ')}` : ''
}

/** Fixed row order under the quote, each with its toggle label. */
export const LANES = [
  ['video', 'Video'],
  ['ray', 'Ray'],
  ['short', 'Short'],
  ['trend', 'Trend'],
]

/** What an empty row says on `day` ("YYYY-MM-DD", Bangladesh). */
export function emptyText(lane, day, today) {
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay()
  if (lane === 'ray') return ray.weekdays.includes(weekday) ? 'No card to talk through' : 'Not a Ray day'
  if (lane === 'trend') return weekday === trends.skipWeekday ? 'Off: Friday' : day > today ? 'Drafted at 8 pm' : 'No trend card'
  return lane === 'video' ? 'No video' : 'No Short'
}

/**
 * Bangladesh day → chips [{ lane, text, badge?, item?, editor? }]. `item` is what that lane's editor
 * needs; `editor` names another editor than the lane's own.
 */
export function laneChips({ rays = [], trends: rows = [], fables, shorts = [], whoWins = [], chats = [], tasks = {} }, now = new Date()) {
  const fable = Object.fromEntries(fables.fables.map((f) => [f.n, f]))
  const chips = [
    ...rays.map((r) => ({
      lane: 'ray',
      at: r.postAt,
      text: `Ray · ${r.n ? `#${r.n}` : r.slug}`,
      badge: rayBadges[r.status],
      item: r,
    })),
    ...rows.map((t) => ({
      lane: 'trend',
      day: t.date,
      text: t.topic,
      badge: trendBadges[trendStatus(t, adminDay(now))],
      item: t,
    })),
    ...fables.fables.map((f) => ({
      lane: 'video',
      at: f.liveAt,
      text: `${fableTag(f)} ${f.name}${shared(tasks[`fable-${f.n}`])}`,
      badge: fableStatus(f, tasks[`fable-${f.n}`], now),
      item: f,
    })),
    ...shorts.map((s) => ({
      lane: 'short',
      at: s.publishAt,
      editor: 'fableShort',
      text: `Short ${s.n} · from ${fableTag(fable[s.parent])} ${fable[s.parent].name}`,
      badge: shortStatus(s, tasks[`short-${s.n}`], now),
      item: s,
    })),
    ...whoWins.map((e) => ({
      lane: 'short',
      at: e.liveAt,
      text: `Who Wins ${e.n} · vs ${e.name}`,
      badge: whoWinsStatus(e, tasks[`whowins-${e.n}`], now),
      item: e,
    })),
    ...chats.map((i) => ({
      lane: 'short',
      editor: 'chat',
      day: i.day,
      text: `${chatName(i.text)} · ${ytTrends.time}`,
      badge: i.pinned ? ['default', 'Posted'] : chatDue(i.day, now) ? ['warn', 'Pin comment due'] : i.scheduled ? ['default', 'Scheduled'] : ['muted', 'Planned'],
      item: i,
    })),
  ]
  return chips.reduce((m, { at, day, ...chip }) => ((m[day || adminDay(at)] ||= []).push(chip), m), {})
}

const clock = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Dhaka', hour: 'numeric', minute: '2-digit' })

/**
 * What needs a person today (Bangladesh), earliest first: [{ id, when, text, editor?, item? }].
 * Posts that go out by themselves are left out; anything late from earlier days stays in.
 */
export function todoItems({ fables, whoWins = [], chats = [], trends: rows = [], tasks = {} }, now = new Date()) {
  const today = adminDay(now)
  const due = (at) => adminDay(at) <= today
  const draft = openTrendDraft(rows, trends.postHourUtc, now)
  const items = [
    ...fables.fables
      .filter((f) => due(f.liveAt) && fableStatus(f, tasks[`fable-${f.n}`], now)[1] !== 'Done')
      .map((f) => {
        const left = FABLE_TASKS.filter((k) => !tasks[`fable-${f.n}`]?.done?.[k]).map((k) => FABLE_LABELS[k].toLowerCase())
        return { id: `fable-${f.n}`, at: f.liveAt, text: `${fableTag(f)} ${f.name}: ${left.join(', ')}`, editor: 'video', item: f }
      }),
    ...whoWins
      .filter((e) => due(e.liveAt) && whoWinsStatus(e, tasks[`whowins-${e.n}`], now)[1] !== 'Done')
      .map((e) => {
        const todo = tasks[`whowins-${e.n}`]?.done?.comment ? 'pin the comment' : 'post the comment and pin it'
        return { id: `whowins-${e.n}`, at: e.liveAt, text: `Discipline vs ${e.name}: ${todo}`, editor: 'short', item: e }
      }),
    ...chats
      .filter((i) => i.day <= today && !i.pinned && (!i.scheduled || chatDue(i.day, now)))
      .map((i) => ({
        id: `chat-${i.id}`,
        at: `${i.day}T23:00:00+06:00`,
        text: `${uploadKit(i.text).title}: ${i.scheduled ? 'pin the comment' : 'make the video, schedule it, pin the comment'}`,
        editor: 'chat',
        item: i,
      })),
    ...(draft
      ? [{
          id: 'trend',
          at: new Date(now).setUTCHours(trends.postHourUtc, 0, 0, 0),
          text: `Approve the trend card "${draft.topic}"`,
          editor: 'trend',
          item: draft,
        }]
      : []),
    // Fable Shorts are uploaded from the Mac, so this one has no panel to open.
    ...fableAlerts(fables, tasks, now)
      .filter((a) => a.label === 'Shorts' && a.variant === 'danger')
      .map((a) => ({ id: 'shorts', at: now, text: a.text })),
  ]
  return items
    .sort((a, b) => new Date(a.at) - new Date(b.at))
    .map(({ at, ...item }) => ({ ...item, when: new Date(at) <= now ? 'Now' : clock.format(new Date(at)) }))
}
