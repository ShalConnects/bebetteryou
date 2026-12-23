import Link from 'next/link'
import { CircleCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import IgnoreButton from '@/components/dashboard/IgnoreButton'
import { formatStatus } from '@/libs/print-format'
import { formatScheduleWhen, manageQuotesHref, plural, slotStatus } from '@/libs/dashboard-ops'
import { experimentHref } from '@/config/dashboard'
import { slotOnDate } from '@/libs/social/post-slot'

const calendar = manageQuotesHref({ section: 'schedules' })
/** The one row you may skip for the day (✕); every other row has to be done. */
const OPTIONAL = 'Trends'

/** Today's to-dos, worst first. Upcoming posts live on the calendar, so only missed ones show here. `hidden`: texts crossed out today. */
export default function AttentionStrip({
  failures = [],
  orders = [],
  upcoming = [],
  brokenSocial = [],
  shalAlerts = [],
  fableAlerts = [],
  contentTodos = 0,
  weekReviewMisses = [],
  emptyDays = [],
  shortsBacklog = null,
  trendMisses = [],
  openIdeas = 0,
  hidden = [],
}) {
  const trendTab = manageQuotesHref({ section: 'schedules' })
  const overdue = upcoming.filter((row) => slotStatus(row) === 'overdue')
  const items = [
    failures.length && ['danger', 'Failed', `${plural(failures.length, 'schedule')} failed — retry from the calendar`, calendar],
    overdue.length && [
      'danger',
      'Overdue',
      `${overdue.map((r) => r.slug).join(', ')} missed ${formatScheduleWhen(overdue[0].runAt)} — goes out with the next 8 pm run`,
      calendar,
    ],
    weekReviewMisses.length && [
      'danger',
      'Week',
      `Week review didn't post to ${weekReviewMisses.join(', ')}`,
      manageQuotesHref({ section: 'week' }),
    ],
    trendMisses.length && ['danger', 'Trend', `Trend card didn't post: ${trendMisses.join(', ')}. Retry from the Trend tab`, trendTab],
    contentTodos && ['warn', 'Content', `${plural(contentTodos, 'task')} to do on the Content page`, manageQuotesHref({})],
    ...[...shalAlerts, ...fableAlerts].map((a) => [a.variant, a.label, a.text, a.href]),
    ...brokenSocial.map((n) => ['danger', 'Connect', `${n.label}: ${n.lastError}`, '/dashboard/integrations']),
    emptyDays.length && [
      'warn',
      'No card',
      `Nothing scheduled for ${emptyDays.map((d) => formatScheduleWhen(slotOnDate(d))).join(', ')}`,
      manageQuotesHref({ section: 'new', date: emptyDays[0] }),
    ],
    shortsBacklog != null && shortsBacklog < 3 && [
      shortsBacklog ? 'warn' : 'danger',
      'Shorts',
      `YouTube Shorts queue: ${plural(shortsBacklog, 'day')} left — publish more cards`,
      manageQuotesHref({ section: 'new' }),
    ],
    ...orders.map((o) => [
      o.canFulfill ? 'danger' : 'warn',
      'Order',
      `${o.orderNumber} — ${formatStatus(o.status)} · ${o.customerName || o.customerEmail}`,
      o.href,
    ]),
    openIdeas && ['muted', 'Ideas', `💡 ${plural(openIdeas, 'open idea')}`, experimentHref],
  ].filter((item) => item && !hidden.includes(item[2]))

  if (!items.length) {
    return (
      <p className="flex items-center gap-2 text-muted-foreground">
        <CircleCheck className="size-4 text-primary" aria-hidden /> Nothing needs attention.
      </p>
    )
  }

  return (
    <ul className="divide-y divide-border">
      {items.map(([variant, label, text, href]) => (
        <li key={text} className="flex items-center gap-2">
          <Link href={href} className="flex min-w-0 flex-1 items-center gap-3 py-2.5 hover:text-foreground">
            <Badge variant={variant} className="w-16 justify-center">
              {label}
            </Badge>
            <span className="min-w-0 sm:truncate">{text}</span>
          </Link>
          {label === OPTIONAL ? <IgnoreButton endpoint="/api/hide" body={{ text }} /> : null}
        </li>
      ))}
    </ul>
  )
}
