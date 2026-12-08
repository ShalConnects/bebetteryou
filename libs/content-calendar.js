/** Rows the content calendar shows under each day's quote card (pure, shared by page and calendar). */
import { ray } from '@/config/ray'
import { trends } from '@/config/trends'
import { adminDay, rayBadges, trendBadges } from '@/libs/dashboard-ops'
import { fableStatus } from '@/libs/fables/plan'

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
 * Bangladesh day → chips [{ lane, text, badge?, item?, open }]. `item` is what that lane's editor
 * needs; `open` starts it expanded when it needs you now (Ray to approve within 2 days, today's
 * trend draft, a live fable with checklist left).
 */
export function laneChips({ rays = [], trends: rows = [], fables, shorts = [], tasks = {} }, now = new Date()) {
  const today = adminDay(now)
  const fable = Object.fromEntries(fables.fables.map((f) => [f.n, f]))
  const chips = [
    ...rays.map((r) => ({
      lane: 'ray',
      at: r.postAt,
      text: `Ray · ${r.n ? `#${r.n}` : r.slug}`,
      badge: rayBadges[r.status],
      item: r,
      open: r.status === 'draft' && new Date(r.postAt) - now < 2 * 864e5,
    })),
    ...rows.map((t) => ({
      lane: 'trend',
      day: t.date,
      text: t.topic,
      badge: trendBadges[t.status],
      item: t,
      open: t.status === 'draft' && t.date >= today,
    })),
    ...fables.fables.map((f) => {
      const badge = fableStatus(f, tasks[`fable-${f.n}`], now)
      return { lane: 'video', at: f.liveAt, text: `#${f.n} ${f.name}`, badge, item: f, open: badge[0] === 'warn' }
    }),
    ...shorts.map((s) => ({
      lane: 'short',
      at: s.publishAt,
      text: `Short ${s.n} · from #${s.parent} ${fable[s.parent].name}${tasks[`short-${s.n}`]?.link ? ' ✓' : ''}`,
    })),
  ]
  return chips.reduce((m, { at, day, ...chip }) => ((m[day || adminDay(at)] ||= []).push(chip), m), {})
}
