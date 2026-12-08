import FillSchedule from '@/components/dashboard/FillSchedule'
import ScheduleBoard from '@/components/dashboard/ScheduleBoard'
import ScheduleCalendar from '@/components/dashboard/ScheduleCalendar'
import QuoteManager from '@/components/dashboard/QuoteManager'
import QuoteEditor from '@/components/dashboard/QuoteEditor'
import { RayItem } from '@/components/dashboard/RayBoard'
import TrendBoard, { TrendItem } from '@/components/dashboard/TrendBoard'
import { FableRow } from '@/components/dashboard/FableBoard'
import fables from '@/data/fables.json'
import { shortSlots, shortsToUpload } from '@/libs/fables/plan'
import { readFableTasks } from '@/libs/fables/store'
import BulkAdd from '@/components/dashboard/BulkAdd'
import WeekReview from '@/components/dashboard/WeekReview'
import QuoteForm from '@/components/site/QuoteForm'
import { DashPage, DashPanel, PageTabs } from '@/components/dashboard/ui'
import { contentAliases, contentParents, contentTabs, quoteTabs } from '@/config/dashboard'
import { laneChips } from '@/libs/content-calendar'
import { requireAdminPage } from '@/libs/dashboard-auth'
import { scriptureThemeOptions } from '@/libs/manage-scripture'
import { readPostsBySlugs } from '@/libs/social/post-store'
import { listAllSchedules } from '@/libs/social/schedule-store'
import { nextQuoteN, readQuotes } from '@/libs/quotes-store'
import { readTags, tagNames } from '@/libs/tags-store'
import { fridayWeekRange, pickWeekReviewQuotes, publicRange } from '@/libs/week-review'
import { rayBoard } from '@/libs/ray/plan'
import { readTrends } from '@/libs/trends/store'
import { resolveTelegramKeys } from '@/libs/integrations/credentials'
import { postDaysLabel } from '@/config/social'

export const metadata = { title: 'Content' }

/** Each tab fetches only what it renders. */
/** Tag catalog, tagged examples and existing texts: what tag suggestions and duplicate checks need. */
async function laneProps(quotes) {
  const withText = quotes.filter((q) => q.text)
  return {
    tagCatalog: await readTags(),
    trainingQuotes: withText.filter((q) => q.tags?.length).map(({ text, tags }) => ({ text, tags })),
    catalog: withText.map(({ n, slug, text }) => ({ n, slug, text })),
  }
}

const tabs = {
  async schedules(quotes, params) {
    const [schedules, ray, trends, tasks, { alertChats }, tags, themeOptions] = await Promise.all([
      listAllSchedules({ limit: 100 }),
      rayBoard(),
      readTrends(),
      readFableTasks(),
      resolveTelegramKeys(),
      readTags(),
      scriptureThemeOptions(),
    ])
    const postsBySlug = await readPostsBySlugs(schedules.map((s) => s.slug))
    const lanes = laneChips({ rays: ray.items, trends, fables, shorts: shortSlots(fables), tasks })
    const trendDay = new Date().toISOString().slice(0, 10)
    const editor = {
      quote: (quote) => <QuoteEditor quote={quote} tagOptions={tagNames(tags)} themeOptions={themeOptions} />,
      ray: (item) => <RayItem item={item} />,
      trend: (item) => <TrendItem item={item} today={trendDay} />,
      video: (fable) => <FableRow fable={fable} data={fables} tasks={tasks} />,
    }
    const toUpload = shortsToUpload(fables, tasks).length
    return (
      <>
        <DashPanel
          title="Calendar"
          description={`Cards ${postDaysLabel} at 8 pm BD. Ray talks through Mon/Wed/Sat cards (approve up to 2 days ahead). Trend card drafted 8 pm, approve by 11 pm (not Fridays). ${fables.pattern}. Click anything to open it.`}
          action={<FillSchedule />}
        >
          <div className="mb-4 space-y-2 text-sm text-muted-foreground">
            <p>
              Ray, last 7 days: ${ray.spend.toFixed(2)} of ${ray.cap} · about ${ray.cost.toFixed(2)} a video
              {toUpload ? ` · ${toUpload} fable Shorts to upload: npm run fable-shorts -- --apply` : ''}
            </p>
            <TrendBoard latest={trends[0]} today={trendDay} alerts={alertChats} />
          </div>
          <ScheduleCalendar
            schedules={schedules}
            quotes={quotes}
            postsBySlug={postsBySlug}
            lanes={lanes}
            editor={editor}
            hidden={String(params.hide || '').split(',').filter(Boolean)}
            past={params.past === '1'}
          />
        </DashPanel>
        <DashPanel title="Queue & history" description="Green posted, red failed, grey waiting — per network.">
          <ScheduleBoard
            initial={schedules}
            postsBySlug={postsBySlug}
            covers={Object.fromEntries(quotes.map((q) => [q.slug, q.src]))}
          />
        </DashPanel>
      </>
    )
  },
  async cards(quotes, params) {
    const retry = String(params.retry || '').split(',').map((s) => s.trim()).filter(Boolean)
    const [tags, themeOptions] = await Promise.all([readTags(), scriptureThemeOptions()])
    return (
      <QuoteManager
        quotes={quotes}
        tagOptions={tagNames(tags)}
        themeOptions={themeOptions}
        initialSlug={String(params.quote || '').trim() || null}
        initialRetry={retry}
        initialTag={String(params.tag || '')}
      />
    )
  },
  async new(quotes, params) {
    const [lane, themeOptions] = await Promise.all([laneProps(quotes), scriptureThemeOptions()])
    return (
      <DashPanel>
        <QuoteForm
          {...lane}
          nextN={nextQuoteN(quotes)}
          tagOptions={tagNames(lane.tagCatalog)}
          themeOptions={themeOptions}
          postDate={params.date}
        />
      </DashPanel>
    )
  },
  async bulk(quotes) {
    return (
      <DashPanel description="Paste many quotes, one per line. Review the cleaned text, author, tag and theme (or let AI detect them), then create them as drafts.">
        <BulkAdd {...await laneProps(quotes)} themeOptions={await scriptureThemeOptions()} />
      </DashPanel>
    )
  },
  async week(quotes) {
    const range = fridayWeekRange()
    const { quotes: weekQuotes, mode } = await pickWeekReviewQuotes(quotes, range)
    return (
      <DashPanel description="Publishes itself every Friday at 8 pm Bangladesh time: Sat–Thu cards as a carousel, collage, YouTube Short, Threads thread and digest email. Use the button to preview or go early.">
        <WeekReview quotes={weekQuotes} range={publicRange(range)} mode={mode} />
      </DashPanel>
    )
  },
}

export default async function AdminQuotesPage({ searchParams }) {
  await requireAdminPage()
  const params = (await searchParams) || {}
  const asked = contentAliases[params.section] || params.section
  const section = Object.hasOwn(tabs, asked) ? asked : params.quote ? 'cards' : 'schedules'
  const active = contentParents[section] || section
  const body = await tabs[section](await readQuotes(), params)

  return (
    <DashPage
      title="Content"
      description="One calendar for everything that posts — quote cards, Ray, trends and fables — plus the quote library."
      tabs={contentTabs}
      active={active}
    >
      {active === 'cards' ? <PageTabs tabs={quoteTabs} active={section} /> : null}
      {body}
    </DashPage>
  )
}
