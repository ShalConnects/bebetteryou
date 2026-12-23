import { appConfig } from '@/config/app'
import { rangeStart } from '@/libs/analytics'
import { analyticsReady, countVisitors } from '@/libs/analytics-store'
import { logError } from '@/libs/logger'
import { subscriberCounts } from '@/libs/newsletter'
import { presentPrintOrder } from '@/libs/print-format'
import { listOrders, printOrdersReady } from '@/libs/print-orders'
import { cachedReadyNetworks } from '@/libs/social/status-cache'
import { readPostsBySlugs } from '@/libs/social/post-store'
import { countYoutubeShortsBacklog } from '@/libs/social/run-daily-youtube-short'
import { listAllSchedules } from '@/libs/social/schedule-store'
import { emptyPostDays } from '@/libs/social/post-slot'
import { lastWeekReviewSlug } from '@/libs/week-review'
import { verseKeys } from '@/libs/social/verse-short'
import { readTrends } from '@/libs/trends/store'
import {
  networkLastActivity,
  scheduleFailures,
  upcomingPending,
} from '@/libs/dashboard-ops'
import { shalAlerts } from '@/libs/shal-social/alerts'
import fables from '@/data/fables.json'
import { fableAlerts } from '@/libs/fables/plan'
import { todoItems } from '@/libs/content-calendar'
import { whoWinsAlerts } from '@/libs/fables/whowins'
import { researchAlerts, ytChatIdeas } from '@/libs/yt-trends/plan'
import whoWins from '@/data/whowins.json'
import { readFableTasks } from '@/libs/fables/store'
import { hiddenToday } from '@/libs/dashboard-hidden'
import { countOpenIdeas, readIdeas } from '@/libs/ideas/store'
import { nextQuoteN } from './quotes-store'
import { isThought } from './thought'

/** One overview panel failing (Mongo down, analytics off) must not blank the page. */
async function settle(label, run, fallback) {
  try {
    return await run()
  } catch (error) {
    logError(`Dashboard overview: ${label} unavailable`, error)
    return fallback
  }
}

const ordersToAct = async () =>
  printOrdersReady()
    ? (await listOrders(50)).map(presentPrintOrder).filter((o) => o.canMarkPaid || o.canFulfill)
    : []

/** This week's and last week's unique visitors, for the stat and its trend. */
async function weekVisitors() {
  if (!appConfig.features.enableAnalytics || !analyticsReady()) return null
  const start = rangeStart(7)
  const [now, prev] = await Promise.all([countVisitors(start), countVisitors(rangeStart(14), start)])
  return { now, prev }
}


/** The YT-trend reminder, plus any Shorts warning the Content to-do has no row for. Everything else due is counted by `contentTodoCount`. */
const contentAlerts = async () => [...researchAlerts(), ...fableAlerts(fables, await readFableTasks()).filter((a) => a.label === 'Shorts' && a.variant !== 'danger')]

/** How many rows the Content page's "Your to-do" shows right now (same function, so both pages agree). */
async function contentTodoCount() {
  const [tasks, ideas, trends] = await Promise.all([readFableTasks(), readIdeas(), readTrends()])
  const chats = ytChatIdeas(ideas).filter((i) => i.day)
  return todoItems({ fables, whoWins: whoWins.episodes, chats, trends, tasks }).length
}

export async function adminOverview(quotes) {
  const [stats, social, schedules, orders, subscribers, visitors, shal, fable, contentTodos, openIdeas, trend, hidden] = await Promise.all([
    { total: quotes.length, next: nextQuoteN(quotes.filter((q) => !isThought(q))) },
    settle('social networks', cachedReadyNetworks, []),
    listAllSchedules({ limit: 100 }),
    settle('print orders', ordersToAct, []),
    settle('subscribers', subscriberCounts, null),
    settle('analytics', weekVisitors, null),
    settle('ShalConnects alerts', shalAlerts, []),
    settle('Content alerts', contentAlerts, []),
    settle('Content to-dos', contentTodoCount, 0),
    settle('Ideas', countOpenIdeas, 0),
    settle('Trends', trendAttention, { trendMisses: [] }),
    settle('Hidden rows', hiddenToday, []),
  ])
  const scheduleSlugs = schedules.map((s) => s.slug)
  const quoteSlugs = quotes.map((q) => q.slug).filter(Boolean)
  const weekSlug = lastWeekReviewSlug()
  const postsBySlug = await readPostsBySlugs([
    ...new Set([...scheduleSlugs, ...quoteSlugs, weekSlug, ...verseKeys(quotes)]),
  ])
  const weekMisses = Object.entries(postsBySlug[weekSlug] || {}).filter(([, p]) => !p.ok)
  const failures = scheduleFailures(schedules, { postsBySlug })
  return {
    stats: { ...stats, subscribers, visitors },
    social,
    schedules,
    postsBySlug,
    networkActivity: networkLastActivity(schedules),
    attention: {
      failures,
      orders,
      upcoming: upcomingPending(schedules, 3),
      brokenSocial: social.filter((n) => n.lastError),
      shalAlerts: shal,
      fableAlerts: fable,
      contentTodos,
      openIdeas,
      hidden,
      weekReviewMisses: weekMisses.map(([id]) => social.find((n) => n.id === id)?.label || id),
      emptyDays: emptyPostDays(schedules, 3),
      shortsBacklog: countYoutubeShortsBacklog(quotes, postsBySlug),
      ...trend,
    },
  }
}

/** Trend cards from the last 7 days that missed a network. */
async function trendAttention(now = new Date()) {
  const today = now.toISOString().slice(0, 10)
  const since = new Date(now - 6 * 864e5).toISOString().slice(0, 10)
  const rows = (await readTrends()).filter((r) => r.date >= since && r.date <= today)
  /** Networks still waiting on approval (e.g. TikTok) aren't misses. */
  const pending = new Set((await cachedReadyNetworks()).filter((n) => n.pending).map((n) => n.id))
  return {
    trendMisses: rows.filter((r) => r.status === 'posted').flatMap((r) => (r.results || []).filter((x) => !x.ok && !pending.has(x.id)).map((x) => `${r.topic}: ${x.id}`)),
  }
}
