import { unstable_cache } from 'next/cache'
import { milestones } from '@/config/milestones'
import { countVisitors } from '@/libs/analytics-store'
import { logError } from '@/libs/logger'
import { stepKey, newlyReached, progress } from '@/libs/milestones-plan'
import { readReached, saveReached } from '@/libs/milestones-store'
import { subscriberCounts } from '@/libs/newsletter'
import { isQuotePublic } from '@/libs/quote-visibility'
import { readQuotes } from '@/libs/quotes-store'
import { youtubeGet } from '@/libs/social/providers/youtube'
import { alertTelegramText } from '@/libs/social/providers/telegram'

/** A source that is down or not connected gives null, so that card says so instead of showing 0. */
const safe = (label, read) => read().catch((error) => (logError(`Milestones: ${label}`, error), null))

async function channelStats() {
  const { items } = await youtubeGet('channels', { part: 'statistics', mine: 'true' })
  return items?.[0]?.statistics || {}
}

/** Asked at most once an hour: YouTube's daily quota is shared with uploads. */
const cachedStats = unstable_cache(channelStats, ['youtube-channel-stats'], { revalidate: 3600 })

/** YouTube's own channel totals, or null when it can't be reached (dashboard and About). */
export const youtubeStats = () => safe('YouTube', cachedStats)

/** Today's number for every tracked metric: `{ id: number | null }`. */
export async function readValues() {
  const [channel, visitors, readers, quotes] = await Promise.all([
    youtubeStats(),
    safe('visitors', () => countVisitors()),
    safe('readers', async () => (await subscriberCounts(1)).active),
    safe('quotes', async () => (await readQuotes()).filter(isQuotePublic).length),
  ])
  const yt = (k) => (channel ? Number(channel[k] || 0) : null)
  return { 'yt-views': yt('viewCount'), 'yt-subs': yt('subscriberCount'), 'yt-videos': yt('videoCount'), visitors, readers, quotes }
}

/** The page's data: each metric with its number, where it stands on the ladder, and the date each step was first seen. */
export async function milestoneBoard() {
  const [values, reached] = await Promise.all([readValues(), readReached()])
  return milestones.map((m) => ({ ...m, value: values[m.id], ...(values[m.id] == null ? {} : progress(values[m.id], m.ladder)), dates: reached }))
}

/** Daily: save steps passed since the last run and tell the alert list. The very first run only records what is already behind you. */
export async function checkMilestones(now = new Date()) {
  const [values, saved] = await Promise.all([readValues(), readReached()])
  const fresh = newlyReached(milestones, values, saved)
  if (!fresh.length) return { fresh: 0 }
  await saveReached(Object.fromEntries(fresh.map(({ id, step }) => [stepKey(id, step), now.toISOString()])))
  if (Object.keys(saved).length) {
    const label = Object.fromEntries(milestones.map((m) => [m.id, m.label]))
    await alertTelegramText(`🎉 Milestone!\n${fresh.map(({ id, step }) => `${label[id]}: ${step.toLocaleString('en-US')}`).join('\n')}`)
  }
  return { fresh: fresh.length }
}
