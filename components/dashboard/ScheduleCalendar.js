import Link from 'next/link'
import { Clapperboard, Quote, Smartphone, TrendingUp, Video } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { adminDay, adminDays, manageQuotesHref, slotBadges, slotDay, slotStatus } from '@/libs/dashboard-ops'
import { cn } from '@/libs/cn'
import OpenInPanel from '@/components/dashboard/OpenInPanel'
import { LANES, emptyText } from '@/libs/content-calendar'
import { weekReviewWeekday } from '@/config/social'

const PAST_DAYS = 3
const rowLook = 'border-t border-border pt-2 text-xs'

/** The day's quote part: opens the quote's editor in the side panel, or links to New quote / Week review. */
function Day({ quote, editor, href, stacked, children }) {
  const look = cn('flex gap-3 rounded-md text-left transition-opacity hover:opacity-80', stacked && 'flex-col gap-2')
  return quote && editor ? (
    <OpenInPanel title={`Edit #${quote.n}`} summary={children} className={look}>
      {editor(quote)}
    </OpenInPanel>
  ) : (
    <Link href={href} className={look}>
      {children}
    </Link>
  )
}
const ICONS = { quote: Quote, video: Clapperboard, ray: Video, short: Smartphone, trend: TrendingUp }
const icon = (lane) => {
  const Icon = ICONS[lane]
  return <Icon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
}

/**
 * One post slot per day (20:00 Bangladesh). Overdue rows sit on the next run day, since that's
 * when they'll actually go out; an empty day links to New quote with that date picked, and an
 * empty Friday is the automatic week review. Under each card, always in the same order: Video, Ray,
 * Short and Trend rows (`lanes`, from laneChips). The quote and each row open their `editor[lane]` in the
 * side panel; an empty row says why. Lane toggles and the past-days switch are links.
 */
export default function ScheduleCalendar({
  schedules = [],
  quotes = [],
  postsBySlug,
  lanes,
  editor = {},
  hidden = [],
  past = false,
  openTrend,
  days = 12,
}) {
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
  /** Without `lanes` (Today page): just the quote cards, 7 to a row. */
  const quoteOnly = !lanes

  return (
    <div className="space-y-3">
      <div className={cn('flex flex-wrap gap-2', quoteOnly && 'hidden')}>
        <Link href={href({ past: !past })} className={cn(pill, past ? 'text-foreground' : 'text-muted-foreground')}>
          ◀ Last {PAST_DAYS} days
        </Link>
        {LANES.map(([id, label]) => (
          <Link
            key={id}
            href={toggle(id)}
            className={cn(
              pill,
              'inline-flex items-center gap-1',
              hidden.includes(id) ? 'text-muted-foreground line-through' : 'text-foreground'
            )}
          >
            {icon(id)}
            {label}
          </Link>
        ))}
      </div>
      <ol
        className={cn(
          'grid gap-3',
          quoteOnly ? 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7' : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
        )}
      >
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
              <Day
                quote={quote}
                editor={editor.quote}
                stacked={quoteOnly}
                href={manageQuotesHref(
                  first ? { quote: first.slug, section: 'cards' } : review ? { section: 'week' } : { section: 'new', date: key }
                )}
              >
                <span className={cn('aspect-[4/5] shrink-0 overflow-hidden rounded-md bg-muted', quoteOnly ? 'w-full' : 'w-20')}>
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
              </Day>
              {LANES.filter(([lane]) => !quoteOnly && !hidden.includes(lane)).map(([lane]) => {
                const chips = (lanes[key] || []).filter((c) => c.lane === lane)
                return chips.length ? (
                  chips.map((c) => {
                    const open = editor[c.editor || lane]
                    const row = (
                      <span className="flex items-center gap-2">
                        {icon(lane)}
                        <span className="min-w-0 flex-1 truncate text-foreground" title={c.text}>
                          {c.text}
                        </span>
                        {c.badge ? (
                          <Badge variant={c.badge[0]} className="shrink-0">
                            {c.badge[1]}
                          </Badge>
                        ) : null}
                      </span>
                    )
                    return c.item && open ? (
                      <OpenInPanel key={c.text} title={c.text} summary={row} defaultOpen={lane === 'trend' && key === openTrend} className={cn(rowLook, 'hover:opacity-80')}>
                        <ul>{open(c.item)}</ul>
                      </OpenInPanel>
                    ) : (
                      <div key={c.text} className={rowLook}>
                        {row}
                      </div>
                    )
                  })
                ) : (
                  <p
                    key={lane}
                    className="flex items-center gap-2 border-t border-border pt-2 text-xs text-muted-foreground opacity-60"
                  >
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
