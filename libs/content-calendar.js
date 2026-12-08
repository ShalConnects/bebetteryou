/** Lanes the content calendar shows beside each day's quote card (pure, shared by page and calendar). */
import { adminDay, manageQuotesHref, rayBadges, trendBadges } from '@/libs/dashboard-ops'
import { fableStatus } from '@/libs/fables/plan'

export const LANES = [
  ['ray', '🎬 Ray'],
  ['trend', '📈 Trend'],
  ['fables', '🐢 Fables'],
]

/** Bangladesh day "YYYY-MM-DD" → chips [{ lane, text, badge?, href }]. */
export function laneChips({ rays = [], trends = [], fables, shorts = [], tasks = {} }) {
  const tab = (section) => manageQuotesHref({ section })
  const chips = [
    ...rays.map((r) => ({
      lane: 'ray',
      at: r.postAt,
      text: `🎬 Ray · ${r.n ? `#${r.n}` : r.slug}`,
      badge: rayBadges[r.status],
      href: tab('ray'),
    })),
    ...trends.map((t) => ({
      lane: 'trend',
      day: t.date,
      text: `📈 ${t.topic}`,
      badge: trendBadges[t.status],
      href: tab('trend'),
    })),
    ...fables.fables.map((f) => ({
      lane: 'fables',
      at: f.liveAt,
      text: `${f.emoji} #${f.n} ${f.name}`,
      badge: fableStatus(f, tasks[`fable-${f.n}`]),
      href: `${tab('fables')}#fable-${f.n}`,
    })),
    ...shorts.map((s) => ({
      lane: 'fables',
      at: s.publishAt,
      text: `▶ Short ${s.n}${tasks[`short-${s.n}`]?.link ? ' ✓' : ''}`,
      href: tab('fables'),
    })),
  ]
  return chips.reduce((m, { at, day, ...chip }) => ((m[day || adminDay(at)] ||= []).push(chip), m), {})
}
