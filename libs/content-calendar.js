/** Rows the content calendar shows under each day's quote card (pure, shared by page and calendar). */
import { ray } from '@/config/ray'
import { trends } from '@/config/trends'
import { ytTrends } from '@/config/yt-trends'
import { adminDay, rayBadges, trendBadges, trendStatus } from '@/libs/dashboard-ops'
import { fableStatus, fableTag } from '@/libs/fables/plan'
import { whoWinsStatus } from '@/libs/fables/whowins'
import { chatDue, uploadKit } from '@/libs/yt-trends/plan'

/** Fixed row order under the quote, each with its toggle label. */
/** " · also on facebook, linkedin" once a fable video has been cross-posted. */
const shared = (task) => {
  const on = (task?.results || []).filter((r) => r.ok).map((r) => r.id)
  return on.length ? ` · also on ${on.join(', ')}` : ''
}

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
      text: `Short ${s.n} · from #${s.parent} ${fable[s.parent].name}${tasks[`short-${s.n}`]?.link ? ' ✓' : ''}${shared(tasks[`short-${s.n}`])}`,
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
      text: `YT chat · ${uploadKit(i.text).title} · ${ytTrends.time}`,
      badge: i.pinned ? ['default', 'Posted'] : chatDue(i.day, now) ? ['warn', 'Pin comment due'] : ['muted', 'Planned'],
      item: i,
    })),
  ]
  return chips.reduce((m, { at, day, ...chip }) => ((m[day || adminDay(at)] ||= []).push(chip), m), {})
}
