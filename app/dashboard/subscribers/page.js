import AnalyticsBoard from '@/components/dashboard/AnalyticsBoard'
import CleanupSuppressions from '@/components/dashboard/CleanupSuppressions'
import DigestNotify from '@/components/dashboard/DigestNotify'
import ImportSubscribers from '@/components/dashboard/ImportSubscribers'
import NewsletterDeliveryEvents from '@/components/dashboard/NewsletterDeliveryEvents'
import NotifySubscribers from '@/components/dashboard/NotifySubscribers'
import QuoteSendFailures from '@/components/dashboard/QuoteSendFailures'
import SubscriberTable from '@/components/dashboard/SubscriberTable'
import TestNewsletterMail from '@/components/dashboard/TestNewsletterMail'
import PanelButton from '@/components/dashboard/PanelButton'
import { DashPage, DashPanel } from '@/components/dashboard/ui'
import { audiencePanels } from '@/config/dashboard'
import { listPosts } from '@/libs/blog'
import { readBooks } from '@/libs/books-store'
import { requireAdminPage } from '@/libs/dashboard-auth'
import { logError } from '@/libs/logger'
import {
  listNewsletterSubscribersPage,
  listNewsletterTestEmails,
  listQuoteSendFailures,
} from '@/libs/newsletter'
import { listNewsletterDeliveryEvents } from '@/libs/resend-webhook'
import { readQuotes } from '@/libs/quotes-store'

export const metadata = { title: 'Audience' }
export const dynamic = 'force-dynamic'

const DEFAULT_PAGE_SIZE = 50

function parsePage(value) {
  const n = Number.parseInt(String(value || '1'), 10)
  return Number.isFinite(n) && n > 0 ? n : 1
}

function parseStatus(value) {
  const s = String(value || 'all')
  return s === 'active' || s === 'unsubscribed' ? s : 'all'
}

function parsePageSize(value) {
  const n = Number.parseInt(String(value || String(DEFAULT_PAGE_SIZE)), 10)
  if (!Number.isFinite(n)) return DEFAULT_PAGE_SIZE
  return Math.min(Math.max(n, 10), 200)
}

const str = (v) => (v ? String(v) : null)

const subscriberRow = (row) => ({
  email: row.email,
  prefs: row.prefs || { quotes: false, blog: false, books: false },
  unsubscribedAt: str(row.unsubscribedAt),
  createdAt: str(row.createdAt),
})

const failureRow = (row) => ({
  id: String(row._id),
  email: row.email,
  kind: row.kind,
  error: row.error || 'Send failed',
  createdAt: str(row.createdAt),
})

const deliveryRow = (row) => ({
  id: String(row._id),
  email: row.email,
  type: row.type,
  message: row.message || '',
  bounceType: row.bounceType || '',
  bounceSubType: row.bounceSubType || '',
  createdAt: str(row.createdAt),
})

const pick = (list, label) => list.map((x) => ({ slug: x.slug, label: label(x) }))

/**
 * One page: Insights (traffic, top pages, shares), with Subscribers, Sends & bounces, Import CSV, Test email
 * and Notify in the side panel. Old ?section= links, and the table's own ?page=/?status=, open the matching panel.
 */
async function audience(params) {
  const posts = pick(
    [...listPosts()].sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))),
    (p) => p.title
  )
  const books = pick(readBooks(), (b) => (b.author ? `${b.title} — ${b.author}` : b.title))
  const [{ rows, ...meta }, failures, events, testEmails, allQuotes] = await Promise.all([
    listNewsletterSubscribersPage({
      page: parsePage(params.page),
      pageSize: parsePageSize(params.pageSize),
      status: parseStatus(params.status),
    }),
    listQuoteSendFailures(100),
    listNewsletterDeliveryEvents(100),
    listNewsletterTestEmails(100).catch(() => []),
    readQuotes(),
  ])
  const quotes = pick(
    allQuotes.filter((q) => q?.slug && q?.src).sort((a, b) => (b.n || 0) - (a.n || 0)),
    (q) => (q.author ? `#${q.n} — ${q.author}` : `#${q.n}`)
  )
  const opened = params.page || params.status ? 'list' : audiencePanels[params.section]
  const notify = [
    ['Quote digest', <DigestNotify key="d" />],
    ['One quote', <NotifySubscribers key="q" type="quote" options={quotes} />],
    ['Blog post', <NotifySubscribers key="b" type="blog" options={posts} />],
    ['Books', <NotifySubscribers key="k" type="book" options={books} />],
  ]
  return {
    actions: [
      <PanelButton key="list" id="list" label="Subscribers" opened={opened} wide>
        <SubscriberTable subscribers={rows.map(subscriberRow)} {...meta} />
      </PanelButton>,
      <PanelButton key="sends" id="sends" label={`Sends & bounces (${failures.length + events.length})`} opened={opened} wide>
        <DashPanel
          title={`Failed batch sends (${failures.length})`}
          description="Resend failures from quote, digest, blog and book batches. Those addresses still sit in that channel’s 30-day cooldown."
        >
          <QuoteSendFailures failures={failures.map(failureRow)} />
        </DashPanel>
        <DashPanel
          title={`Bounces & spam (${events.length})`}
          description="From Resend webhooks. These addresses are auto-unsubscribed."
        >
          <CleanupSuppressions />
          <NewsletterDeliveryEvents events={events.map(deliveryRow)} />
        </DashPanel>
      </PanelButton>,
      <PanelButton key="import" id="import" label="Import CSV" opened={opened}>
        <ImportSubscribers />
      </PanelButton>,
      <PanelButton key="test" id="test" label="Test email" opened={opened}>
        <TestNewsletterMail emails={testEmails} quotes={quotes} posts={posts} books={books} />
      </PanelButton>,
      <PanelButton key="notify" id="notify" label="Notify" opened={opened}>
        {notify.map(([title, tool]) => (
          <DashPanel key={title} title={title}>
            {tool}
          </DashPanel>
        ))}
      </PanelButton>,
    ],
    body: <AnalyticsBoard range={params.range} />,
  }
}

export default async function AdminSubscribersPage({ searchParams }) {
  await requireAdminPage()
  const params = (await searchParams) || {}
  let page
  try {
    page = await audience(params)
  } catch (error) {
    logError('Subscribers page: Mongo unavailable', error)
    page = {
      body: (
        <p className="text-sm text-red-400">
          Could not reach MongoDB. In Atlas → Network Access, allow your current IP and confirm the cluster is not paused, then
          refresh.
        </p>
      ),
    }
  }

  return (
    <DashPage
      title="Audience"
      description="Who visits and what they do, plus your subscribers. Quote sends go to 100 random subscribers who haven’t had quote mail in 30 days, and only on days a social post succeeds."
      actions={page.actions}
    >
      {page.body}
    </DashPage>
  )
}
