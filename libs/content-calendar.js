/** Lanes the content calendar shows under each day's quote card (pure, shared by page and calendar). */
import { adminDay, rayBadges, trendBadges } from '@/libs/dashboard-ops'
import { fableStatus } from '@/libs/fables/plan'

export const LANES = [
  ['ray', '🎬 Ray'],
  ['trend', '📈 Trend'],
  ['fables', '🐢 Fables'],
]

/**
 * Bangladesh day "YYYY-MM-DD" → chips [{ lane, text, badge?, item?, open }]. `item` is what that lane's
 * editor needs; `open` starts it expanded when it needs you now (Ray to approve within 2 days, today's
 * trend draft, a live fable with checklist left).
 */
export function laneChips({ rays = [], trends = [], fables, shorts = [], tasks = {} }, now = new Date()) {
  const today = adminDay(now)
  const chips = [
    ...rays.map((r) => ({
      lane: 'ray',
      at: r.postAt,
      text: `🎬 Ray · ${r.n ? `#${r.n}` : r.slug}`,
      badge: rayBadges[r.status],
      item: r,
      open: r.status === 'draft' && new Date(r.postAt) - now < 2 * 864e5,
    })),
    ...trends.map((t) => ({
      lane: 'trend',
      day: t.date,
      text: `📈 ${t.topic}`,
      badge: trendBadges[t.status],
      item: t,
      open: t.status === 'draft' && t.date >= today,
    })),
    ...fables.fables.map((f) => {
      const badge = fableStatus(f, tasks[`fable-${f.n}`], now)
      return { lane: 'fables', at: f.liveAt, text: `${f.emoji} #${f.n} ${f.name}`, badge, item: f, open: badge[0] === 'warn' }
    }),
    ...shorts.map((s) => ({ lane: 'fables', at: s.publishAt, text: `▶ Short ${s.n}${tasks[`short-${s.n}`]?.link ? ' ✓' : ''}` })),
  ]
  return chips.reduce((m, { at, day, ...chip }) => ((m[day || adminDay(at)] ||= []).push(chip), m), {})
}
