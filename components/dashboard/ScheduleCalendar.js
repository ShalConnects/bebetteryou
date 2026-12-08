import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import { adminDay, adminDays, manageQuotesHref, slotBadges, slotDay, slotStatus } from '@/libs/dashboard-ops'
import { cn } from '@/libs/cn'
import { LANES } from '@/libs/content-calendar'
import { weekReviewWeekday } from '@/config/social'

/**
 * One post slot per day (20:00 Bangladesh). Overdue rows sit on the next run day, since that's
 * when they'll actually go out; an empty day links to New quote with that date picked, and an
 * empty Friday is the automatic week review. Under each card: that day's Ray, trend and fable chips
 * (`lanes`, from laneChips); `hidden` lanes are toggled off by link, so the page stays server-rendered.
 */
export default function ScheduleCalendar({ schedules = [], quotes = [], postsBySlug, lanes = {}, hidden = [], days = 21 }) {
  const now = Date.now()
  const today = adminDay(now)
  const cover = Object.fromEntries(quotes.map((q) => [q.slug, q]))
  const byDay = {}
  for (const row of schedules) {
    if (!row.runAt || row.status === 'canceled') continue
    ;(byDay[slotDay(row, now, postsBySlug)] ||= []).push({ ...row, status: slotStatus(row, now, postsBySlug) })
  }

  const toggle = (id) =>
    manageQuotesHref({
      section: 'schedules',
      hide: hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id],
    })

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {LANES.map(([id, label]) => (
          <Link
            key={id}
            href={toggle(id)}
            className={cn(
              'rounded-full border border-border px-3 py-1 text-xs',
              hidden.includes(id) ? 'text-muted-foreground line-through' : 'text-foreground'
            )}
          >
            {label}
          </Link>
        ))}
      </div>
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {adminDays(days, now).map(({ key, label }) => {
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
                'flex flex-col gap-1 rounded-lg border border-border bg-card p-2',
                key === today && 'ring-1 ring-primary/60'
              )}
            >
              <Link
                href={manageQuotesHref(
                  first ? { quote: first.slug, section: 'cards' } : review ? { section: 'week' } : { section: 'new', date: key }
                )}
                className="flex flex-col gap-2 rounded-md transition-opacity hover:opacity-80"
              >
                <span className="flex items-center justify-between text-xs text-muted-foreground">
                  {label}
                  {rows.length > 1 ? <span>+{rows.length - 1}</span> : null}
                </span>
                <span className="aspect-[4/5] overflow-hidden rounded-md bg-muted">
                  {quote?.src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={quote.src} alt={`#${quote.n}`} loading="lazy" className="size-full object-cover" />
                  ) : null}
                </span>
                <span className="flex flex-col items-start gap-1">
                  {first ? <span className="max-w-full truncate text-xs text-foreground">{first.slug}</span> : null}
                  <Badge variant={variant}>{text}</Badge>
                </span>
              </Link>
              {(lanes[key] || [])
                .filter((c) => !hidden.includes(c.lane))
                .map((c) => (
                  <Link
                    key={c.text}
                    href={c.href}
                    className="flex flex-col items-start gap-0.5 border-t border-border pt-1 text-xs hover:opacity-80"
                  >
                    <span className="max-w-full truncate text-foreground">{c.text}</span>
                    {c.badge ? <Badge variant={c.badge[0]}>{c.badge[1]}</Badge> : null}
                  </Link>
                ))}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
