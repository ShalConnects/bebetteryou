import TodoList from '@/components/dashboard/TodoList'
import FillSchedule from '@/components/dashboard/FillSchedule'
import ScheduleBoard from '@/components/dashboard/ScheduleBoard'
import ScheduleCalendar from '@/components/dashboard/ScheduleCalendar'
import QuoteManager from '@/components/dashboard/QuoteManager'
import QuoteEditor from '@/components/dashboard/QuoteEditor'
import { asResults } from '@/components/dashboard/SharedOn'
import { RayItem } from '@/components/dashboard/RayBoard'
import TrendBoard, { TrendItem } from '@/components/dashboard/TrendBoard'
import { FableRow, ShortRow, WhoWinsRow } from '@/components/dashboard/FableBoard'
import fables from '@/data/fables.json'
import whoWins from '@/data/whowins.json'
import { shortSlots, shortsToUpload, tiktokBoard } from '@/libs/fables/plan'
import { readFableTasks } from '@/libs/fables/store'
import BulkAdd from '@/components/dashboard/BulkAdd'
import WeekReview from '@/components/dashboard/WeekReview'
import YtTrendGuide from '@/components/dashboard/YtTrendGuide'
import YtChatCard from '@/components/dashboard/YtChatCard'
import TikTokPanel from '@/components/dashboard/TikTokPanel'
import { zernioReady } from '@/libs/social/providers/zernio'
import QuoteForm from '@/components/site/QuoteForm'
import { DashPage, DashPanel } from '@/components/dashboard/ui'
import PanelButton from '@/components/dashboard/PanelButton'
import { contentPanels } from '@/config/dashboard'
import { laneChips, todoItems } from '@/libs/content-calendar'
import { requireAdminPage } from '@/libs/dashboard-auth'
import { scriptureThemeOptions } from '@/libs/manage-scripture'
import { readPostsBySlugs } from '@/libs/social/post-store'
import { listAllSchedules } from '@/libs/social/schedule-store'
import { nextQuoteN, readQuotes } from '@/libs/quotes-store'
import { readTags, tagNames } from '@/libs/tags-store'
import { ytTrends } from '@/config/yt-trends'
import { readIdeas } from '@/libs/ideas/store'
import { ytChatIdeas } from '@/libs/yt-trends/plan'
import { fridayWeekRange, lastFriday, lastWeekReviewSlug, pickWeekReviewQuotes, publicRange } from '@/libs/week-review'
import { withRayResults } from '@/libs/dashboard-ops'
import { rayBoard } from '@/libs/ray/plan'
import { readRays } from '@/libs/ray/store'
import { readTrends } from '@/libs/trends/store'
import { resolveTelegramKeys } from '@/libs/integrations/credentials'
import { networkStatus, postDaysLabel } from '@/config/social'

export const metadata = { title: 'Content' }

/** Tag catalog, tagged examples and existing texts: what tag suggestions and duplicate checks need. */
async function laneProps(quotes) {
  const withText = quotes.filter((q) => q.text)
  return {
    tagCatalog: await readTags(),
    trainingQuotes: withText.filter((q) => q.tags?.length).map(({ text, tags }) => ({ text, tags })),
    catalog: withText.map(({ n, slug, text }) => ({ n, slug, text })),
  }
}

/**
 * One page: the calendar, where every day's quote, video, Ray and trend opens in the side panel, and
 * header buttons for New quote, Bulk add, All quotes, Week review, YT trend and TikTok in the same panel. Old links
 * (?section=cards|new|bulk|week, ?quote=) open the matching panel.
 */
export default async function AdminQuotesPage({ searchParams }) {
  await requireAdminPage()
  const params = (await searchParams) || {}
  const quotes = await readQuotes()
  const [schedules, ray, trends, tasks, { alertChats }, lane, themeOptions, week, rays] = await Promise.all([
    listAllSchedules({ limit: 100 }),
    rayBoard(),
    readTrends(),
    readFableTasks(),
    resolveTelegramKeys(),
    laneProps(quotes),
    scriptureThemeOptions(),
    pickWeekReviewQuotes(quotes, fridayWeekRange()),
    readRays(),
  ])
  const yt = ytChatIdeas(await readIdeas())
  const chats = yt.filter((i) => i.day)
  // Planned chats stay in the list until pinned; `count` limits only the unused ones.
  let fresh = 0
  const ytIdeas = yt.filter((i) => (i.day ? !i.pinned : !i.done && ++fresh <= ytTrends.count))
  const lastWeek = lastWeekReviewSlug()
  const postsBySlug = await readPostsBySlugs([...schedules.map((s) => s.slug), lastWeek])
  const lastReview = { range: publicRange(fridayWeekRange(lastFriday())), misses: asResults(postsBySlug[lastWeek]).filter((r) => !r.ok) }
  const lanes = laneChips({ rays: ray.items, trends, fables, shorts: shortSlots(fables), whoWins: whoWins.episodes, chats, tasks })
  const todos = todoItems({ fables, whoWins: whoWins.episodes, chats, trends, tasks })
  const tagOptions = tagNames(lane.tagCatalog)
  const liveNetworks = networkStatus().filter((n) => n.ready).map((n) => n.id)
  const trendDay = new Date().toISOString().slice(0, 10)
  const editor = {
    quote: (quote) => <QuoteEditor quote={quote} tagOptions={tagOptions} themeOptions={themeOptions} posted={asResults(postsBySlug[quote.slug])} networks={liveNetworks} scheduleId={schedules.find((s) => s.slug === quote.slug && s.status === 'pending')?.id} />,
    ray: (item) => <RayItem item={item} />,
    trend: (item) => <TrendItem item={item} today={trendDay} />,
    short: (episode) => <WhoWinsRow episode={episode} tasks={tasks} />,
    fableShort: (short) => <ShortRow short={short} data={fables} tasks={tasks} />,
    chat: (idea) => (
      <li>
        <YtChatCard idea={idea} />
      </li>
    ),
    video: (fable) => <FableRow fable={fable} data={fables} tasks={tasks} />,
  }
  const toUpload = shortsToUpload(fables, tasks).length
  const noVideo = shortSlots(fables).filter((s) => !tasks[`short-${s.n}`]?.videoUrl).length
  const opened = params.quote ? 'all' : contentPanels[params.section]
  const panel = (id, label, children) => (
    <PanelButton key={id} id={id} label={label} opened={opened}>
      {children}
    </PanelButton>
  )

  const tools = [
    panel('new', 'New quote', <QuoteForm {...lane} nextN={nextQuoteN(quotes)} tagOptions={tagOptions} themeOptions={themeOptions} postDate={params.date} />),
    panel('bulk', 'Bulk add', <BulkAdd {...lane} themeOptions={themeOptions} />),
    panel(
      'all',
      'All quotes',
      <QuoteManager
        quotes={quotes}
        tagOptions={tagOptions}
        themeOptions={themeOptions}
        initialSlug={String(params.quote || '').trim() || null}
        initialRetry={String(params.retry || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)}
        initialTag={String(params.tag || '')}
      />,
    ),
    panel('week', 'Week review', <WeekReview quotes={week.quotes} range={publicRange(fridayWeekRange())} mode={week.mode} last={lastReview} />),
    panel('yt', 'YT trend', <YtTrendGuide ideas={ytIdeas} taken={chats.map((i) => i.day)} />),
    panel('tiktok', 'TikTok', <TikTokPanel rows={tiktokBoard(fables, tasks)} auto={zernioReady()} />),
  ]

  return (
    <DashPage>
      <DashPanel title="Your to-do" description="Only what needs your hand today. Everything else posts by itself.">
        <TodoList items={todos} editor={editor} />
      </DashPanel>
      <DashPanel
        title="Calendar"
        description="Click anything to open it."
        action={
          <div className="flex flex-wrap justify-end gap-2">
            {tools}
            <FillSchedule />
          </div>
        }
      >
        <details className="mb-4 space-y-2 text-sm text-muted-foreground">
          <summary className="cursor-pointer">Schedule rules, Ray spend and trend alerts</summary>
          <p>
            Cards {postDaysLabel} at 8 pm BD. Ray talks through Mon/Wed/Sat cards: AI drafts his script 3 days ahead, and a
            draft you don&apos;t edit or skip is approved 2 days ahead. Trend card drafted 8 pm, approve by 11 pm (not
            Fridays, not on YouTube). {fables.pattern}.
          </p>
          <p>
            Ray, last 7 days: ${ray.spend.toFixed(2)} of ${ray.cap} · about ${ray.cost.toFixed(2)} a video
            {toUpload ? ` · ${toUpload} fable Shorts to upload: npm run fable-shorts -- --apply` : ''}
            {noVideo ? ` · ${noVideo} fable Shorts without a video file: npm run fable-assets -- --apply` : ''}
          </p>
          <TrendBoard latest={trends[0]} today={trendDay} alerts={alertChats} />
        </details>
        <ScheduleCalendar
          schedules={schedules}
          quotes={quotes}
          postsBySlug={postsBySlug}
          lanes={lanes}
          editor={editor}
          hidden={String(params.hide || '')
            .split(',')
            .filter(Boolean)}
          past={params.past === '1'}
          openTrend={params.trend}
        />
      </DashPanel>
      <DashPanel title="Queue & history" description="Where each card went, per network.">
        <ScheduleBoard initial={withRayResults(schedules, rays)} postsBySlug={postsBySlug} covers={Object.fromEntries(quotes.map((q) => [q.slug, q.src]))} />
      </DashPanel>
    </DashPage>
  )
}
