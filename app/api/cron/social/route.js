import { NextResponse } from 'next/server'
import { runDueSocialSchedules } from '@/libs/social/run-due-schedules'
import { runDailyYoutubeShort } from '@/libs/social/run-daily-youtube-short'
import { runDailySerial } from '@/libs/social/run-daily-serial'
import { runBookPin } from '@/libs/social/book-pin'
import { renewThreadsToken } from '@/libs/social/providers/threads'
import { runNewsletterCronPipeline } from '@/libs/newsletter-cron'
import { kickNewsletterSendQueue, processNewsletterSendQueue } from '@/libs/newsletter-send-job'
import {
  kickShalOutreachCron,
  outreachCronEnabled,
  scanSitesRun,
  sendCronBatch,
} from '@/libs/shal-outreach/run'
import { handleApiError } from '@/libs/api'
import { withApiLogging } from '@/libs/api-middleware'
import { logError } from '@/libs/logger'
import { cronAuthorized, kickCron } from '@/libs/secret'
import { fillMeanings } from '@/libs/quote-meaning'
import { weekReviewWeekday } from '@/config/social'
import { ytTrends } from '@/config/yt-trends'
import { publishWeekReview } from '@/libs/week-review-publish'
import { runRay } from '@/libs/ray/run'
import { commentLiveShorts } from '@/libs/fables/comments'
import { crossPostFables } from '@/libs/fables/crosspost'
import { runDuePosts } from '@/libs/shal-social/run'
import { draftTrend, postTrend } from '@/libs/trends/run'
import { sendTodayBrief } from '@/libs/shal-brief'
import { runYtTrends } from '@/libs/yt-trends/run'
import { checkMilestones } from '@/libs/milestones'

/**
 * Daily Vercel Cron (plus the 17:00 UTC trend post):
 * 0) weekly Threads token renewal → 1) due social → 2) quote email → 3) backlog YouTube Short
 * 3b) one card a day to X, lowest number first (X is never fed by the schedule)
 * 3c) Sundays: one book-of-the-week pin on Pinterest
 * 4) Fridays: week in review, as its own run (Threads thread + Short need the time)
 * 4b) Ray videos, as their own run: collect from Higgsfield, post the day's, send the next
 * 4c) today's trend card is drafted in its own run (`?trend=draft`); the second cron (17:00 UTC, `?trend=1`) posts it once approved
 *     and kicks the fable cross-posts (`?fablePosts=1`: fables and fable Shorts already live on YouTube, to the other networks)
 * 5) optional ShalConnects outreach (SHALCONNECTS_OUTREACH_CRON=1) via kicked follow-up.
 * 6) due personal posts (ShalConnects dashboard → Post), as their own run via `?personalPosts=1`.
 * 7) ShalConnects Today headlines, refreshed in this run.
 * 8) YouTube topic ideas with chat scripts, as their own run (`?ytTrends=1`), when `ytTrends.daily` is on.
 * Also: `?emailOnly=1`, `?queue=1`, `?shalOutreach=1` / `?outreachOnly=1`.
 */
export const maxDuration = 300

/** One cron step: its failure is logged and reported, never stops the steps after it. */
async function step(label, run) {
  try {
    return await run()
  } catch (error) {
    logError(`${label} (social cron) failed`, error)
    return { ok: false, error: error.message || 'Failed' }
  }
}

async function handleGet(req) {
  try {
    if (!cronAuthorized(req)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const url = new URL(req.url)
    if (url.searchParams.get('queue') === '1') {
      const result = await processNewsletterSendQueue({ maxMs: 50000 })
      if (result.remaining && !result.error) await kickNewsletterSendQueue()
      return NextResponse.json({ ok: true, ...result })
    }

    if (url.searchParams.get('weekReview') === '1') {
      return NextResponse.json({ ok: true, weekReview: await step('Week review', publishWeekReview) })
    }

    const trendRun = { 1: ['Trend post', postTrend], draft: ['Trend draft', draftTrend] }[url.searchParams.get('trend')]
    if (trendRun) {
      if (url.searchParams.get('trend') === '1') await kickCron('fablePosts=1')
      return NextResponse.json({ ok: true, trend: await step(...trendRun) })
    }

    if (url.searchParams.get('meanings') === '1') {
      return NextResponse.json({ ok: true, meanings: await step('Card meanings', fillMeanings) })
    }

    if (url.searchParams.get('ray') === '1') {
      return NextResponse.json({ ok: true, ray: await step('Ray videos', runRay) })
    }

    if (url.searchParams.get('ytTrends') === '1') {
      return NextResponse.json({ ok: true, ytTrends: await step('YT trend ideas', runYtTrends) })
    }

    if (url.searchParams.get('milestones') === '1') {
      return NextResponse.json({ ok: true, milestones: await step('Milestones', checkMilestones) })
    }

    if (url.searchParams.get('fablePosts') === '1') {
      return NextResponse.json({ ok: true, fablePosts: await step('Fable cross-posts', crossPostFables) })
    }

    if (url.searchParams.get('fableComments') === '1') {
      return NextResponse.json({ ok: true, fableComments: await step('Fable Short comments', commentLiveShorts) })
    }

    if (url.searchParams.get('emailOnly') === '1') {
      const result = await runNewsletterCronPipeline()
      return NextResponse.json({ ok: true, ...result })
    }

    if (url.searchParams.get('siteScan') === '1') {
      return NextResponse.json({ ok: true, siteScan: await step('Outreach site check', scanSitesRun) })
    }

    if (url.searchParams.get('personalPosts') === '1') {
      return NextResponse.json({ ok: true, ...(await step('Personal posts', runDuePosts)) })
    }

    if (url.searchParams.get('shalOutreach') === '1' || url.searchParams.get('outreachOnly') === '1') {
      if (!outreachCronEnabled()) {
        return NextResponse.json({
          ok: true,
          skipped: true,
          reason: 'SHALCONNECTS_OUTREACH_CRON is off',
        })
      }
      try {
        const result = await sendCronBatch()
        return NextResponse.json({
          ok: true,
          shalOutreach: {
            sent: result.sent,
            attempted: result.attempted,
            failures: result.failures,
            durationMs: result.durationMs,
            paused: Boolean(result.paused),
          },
        })
      } catch (error) {
        logError('ShalConnects outreach cron failed', error)
        return NextResponse.json(
          {
            ok: false,
            shalOutreach: { error: error.message || 'Failed' },
          },
          { status: error.status === 409 ? 409 : 500 }
        )
      }
    }

    // Kicked first, so the request is out long before this run returns.
    const weekReviewQueued = new Date().getUTCDay() === weekReviewWeekday
    if (weekReviewQueued) await kickCron('weekReview=1')
    await kickCron('ray=1')
    await kickCron('fableComments=1')
    await kickCron('meanings=1')
    if (ytTrends.daily) await kickCron('ytTrends=1')
    await kickCron('milestones=1')
    // Own run: personal posts due today (scheduled from the ShalConnects dashboard).
    await kickCron('personalPosts=1')
    // Its own run: last in this one, it was cut off when the steps above used the whole time budget.
    await kickCron('trend=draft')
    // Separate invocation so 100 outreach sends get a fresh time budget.
    const outreachCron = outreachCronEnabled()
    if (outreachCron) await kickShalOutreachCron()

    const threadsToken = await step('Threads token renewal', renewThreadsToken)
    const schedules = await runDueSocialSchedules()
    const newsletter = await step('Newsletter', runNewsletterCronPipeline)
    const youtubeShort = await step('Daily YouTube Short', runDailyYoutubeShort)
    const serial = await step('Daily serial (X)', runDailySerial)
    const bookPin = await step('Sunday book pin', runBookPin)
    const news = await step('ShalConnects news, lesson and Telegram brief', sendTodayBrief)

    return NextResponse.json({
      ok: true,
      ...schedules,
      youtubeShort,
      serial,
      bookPin,
      news: Array.isArray(news) ? news.map((t) => t.items.length) : news,
      newsletter,
      threadsToken,
      weekReviewQueued,
      rayQueued: true,
      trendQueued: true,
      shalOutreachQueued: outreachCron,
    })
  } catch (error) {
    logError('Daily social cron failed', error)
    const errorResponse = handleApiError(error)
    if (errorResponse) return errorResponse
    return NextResponse.json({ error: 'Cron failed' }, { status: 500 })
  }
}

export const GET = withApiLogging(handleGet)
