import Link from 'next/link'
import { Clapperboard, Quote, Smartphone, TrendingUp, Video } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { adminDay, adminDays, manageQuotesHref, slotBadges, slotDay, slotStatus } from '@/libs/dashboard-ops'
import { cn } from '@/libs/cn'
import { LANES, emptyText } from '@/libs/content-calendar'
import { weekReviewWeekday } from '@/config/social'

const PAST_DAYS = 3
const ICONS = { quote: Quote, video: Clapperboard, ray: Video, short: Smartphone, trend: TrendingUp }
const icon = (lane) => {
  const Icon = ICONS[lane]
  return <Icon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
}

/**
 * One post slot per day (20:00 Bangladesh). Overdue rows sit on the next run day, since that's
 * when they'll actually go out; an empty day links to New quote with that date picked, and an
 * empty Friday is the automatic week review. Under each card, always in the same order: Video, Ray,
 * Short and Trend rows (`lanes`, from laneChips), each opening its `editor[lane]` in place; an empty row says why. Lane toggles and the past-days
 * switch are links, so the page stays server-rendered.
 */
export default function ScheduleCalendar({ schedules = [], quotes = [], postsBySlug, lanes = {}, editor = {}, hidden = [], past = false, days = 12 }) {
  const now = Date.now()
  const today = adminDay(now)
  const cover = Object.fromEntries(quotes.map((q) => [q.slug, q]))
  const byDay = {}
  for (const row of schedules) {
    if (!row.runAt || row.status === 'canceled') continue
    ;(byDay[slotDay(row, now, postsBySlug)] ||= []).push({ ...row, status: slotStatus(row, now, postsBySlug) })
  }

  const href = (patch) => manageQuotesHref({ section: 'schedules', hide: hidden, past, ...patch })
  const toggle = (id) => href({ hide: hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id] })
  const pill = 'rounded-full border border-border px-3 py-1 text-xs'
  const start = past ? now - PAST_DAYS * 864e5 : now

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Link href={href({ past: !past })} className={cn(pill, past ? 'text-foreground' : 'text-muted-foreground')}>
          ◀ Last {PAST_DAYS} days
        </Link>
        {LANES.map(([id, label]) => (
          <Link
            key={id}
            href={toggle(id)}
            className={cn(pill, 'inline-flex items-center gap-1', hidden.includes(id) ? 'text-muted-foreground line-through' : 'text-foreground')}
          >
            {icon(id)}
            {label}
          </Link>
        ))}
      </div>
      <ol className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {adminDays(days + (past ? PAST_DAYS : 0), start).map(({ key, label }) => {
          const rows = byDay[key] || []
          const [first] = rows
          const quote = first && cover[first.slug]
          const review = !first && new Date(`${key}T12:00:00Z`).getUTCDay() === weekReviewWeekday
          const [variant, text] = first
            ? slotBadges[first.status] || ['muted', first.status]
            : review
              ? ['default', 'Week review']
              : ['muted', 'Empty']
          return (
            <li
              key={key}
              className={cn(
                'flex flex-col gap-2 rounded-lg border border-border bg-card p-3',
                key === today && 'ring-1 ring-primary/60',
                key < today && 'opacity-70'
              )}
            >
              <Link
                href={manageQuotesHref(
                  first ? { quote: first.slug, section: 'cards' } : review ? { section: 'week' } : { section: 'new', date: key }
                )}
                className="flex gap-3 rounded-md transition-opacity hover:opacity-80"
              >
                <span className="aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-md bg-muted">
                  {quote?.src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={quote.src} alt={`#${quote.n}`} loading="lazy" className="size-full object-cover" />
                  ) : null}
                </span>
                <span className="flex min-w-0 flex-col items-start gap-1">
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    {icon('quote')}
                    {label}
                    {rows.length > 1 ? ` · +${rows.length - 1}` : ''}
                  </span>
                  {first ? <span className="max-w-full truncate text-xs text-foreground">{first.slug}</span> : null}
                  <Badge variant={variant}>{text}</Badge>
                </span>
              </Link>
              {LANES.filter(([lane]) => !hidden.includes(lane)).map(([lane]) => {
                const chips = (lanes[key] || []).filter((c) => c.lane === lane)
                return chips.length ? (
                  chips.map((c) => (
                    <details key={c.text} open={c.open} className="border-t border-border pt-2 text-xs">
                      <summary className={cn('flex flex-wrap items-center gap-2', c.item ? 'cursor-pointer' : 'list-none')}>
                        {icon(lane)}
                        <span className="min-w-0 truncate text-foreground">{c.text}</span>
                        {c.badge ? <Badge variant={c.badge[0]}>{c.badge[1]}</Badge> : null}
                      </summary>
                      {c.item && editor[c.lane] ? <ul className="mt-2">{editor[c.lane](c.item)}</ul> : null}
                    </details>
                  ))
                ) : (
                  <p key={lane} className="flex items-center gap-2 border-t border-border pt-2 text-xs text-muted-foreground opacity-60">
                    {icon(lane)}
                    {emptyText(lane, key, today)}
                  </p>
                )
              })}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
