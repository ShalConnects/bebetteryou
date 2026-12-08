import FillSchedule from '@/components/dashboard/FillSchedule'
import ScheduleBoard from '@/components/dashboard/ScheduleBoard'
import ScheduleCalendar from '@/components/dashboard/ScheduleCalendar'
import QuoteManager from '@/components/dashboard/QuoteManager'
import RayBoard from '@/components/dashboard/RayBoard'
import TrendBoard from '@/components/dashboard/TrendBoard'
import FableBoard from '@/components/dashboard/FableBoard'
import fables from '@/data/fables.json'
import { shortSlots } from '@/libs/fables/plan'
import { readFableTasks } from '@/libs/fables/store'
import BulkAdd from '@/components/dashboard/BulkAdd'
import WeekReview from '@/components/dashboard/WeekReview'
import QuoteForm from '@/components/site/QuoteForm'
import { DashPage, DashPanel, PageTabs } from '@/components/dashboard/ui'
import { contentParents, contentTabs, quoteTabs } from '@/config/dashboard'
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
    const [schedules, { items: rays }, trends, tasks] = await Promise.all([
      listAllSchedules({ limit: 100 }),
      rayBoard(),
      readTrends(),
      readFableTasks(),
    ])
    const postsBySlug = await readPostsBySlugs(schedules.map((s) => s.slug))
    const lanes = laneChips({ rays, trends, fables, shorts: shortSlots(fables), tasks })
    return (
      <>
        <DashPanel
          title="Next 3 weeks"
          description={`Cards go out ${postDaysLabel} at 8 pm Bangladesh time (14:00 UTC cron). ${fables.pattern}.`}
          action={<FillSchedule />}
        >
          <ScheduleCalendar
            schedules={schedules}
            quotes={quotes}
            postsBySlug={postsBySlug}
            lanes={lanes}
            hidden={String(params.hide || '').split(',').filter(Boolean)}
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
  async ray() {
    return (
      <DashPanel description="Ray talks through the Mon, Wed and Sat cards. Approve a script and it goes to Higgsfield up to two days ahead; the finished video posts at 8 pm to YouTube Shorts, Instagram Reels, Facebook, Threads, Pinterest and LinkedIn in place of that card's post there.">
        <RayBoard {...await rayBoard()} />
      </DashPanel>
    )
  },
  async trend() {
    return (
      <DashPanel description="At 8 pm Bangladesh time a card is drafted from today's US trends (Google, X and Bluesky take turns). Approve it by 11 pm and it posts everywhere; skipped or unapproved days post nothing. Fridays are skipped.">
        <TrendBoard rows={(await readTrends()).slice(0, 14)} today={new Date().toISOString().slice(0, 10)} alerts={(await resolveTelegramKeys()).alertChats} />
      </DashPanel>
    )
  },
  async fables() {
    return (
      <DashPanel
        description={`${fables.pattern}. Long fables are scheduled in YouTube Studio. When one goes live: pin its comment, paste the description, upload the .srt and add it to the playlist. Save each video's link once — the copied description only links fables that are already live, and fable Shorts use it.`}
      >
        <FableBoard data={fables} shorts={shortSlots(fables)} tasks={await readFableTasks()} />
      </DashPanel>
    )
  },
}

export default async function AdminQuotesPage({ searchParams }) {
  await requireAdminPage()
  const params = (await searchParams) || {}
  const section = Object.hasOwn(tabs, params.section) ? params.section : params.quote ? 'cards' : 'schedules'
  const active = contentParents[section] || section
  const body = await tabs[section](await readQuotes(), params)

  return (
    <DashPage
      title="Content"
      description="One calendar for everything that posts, plus quotes, Ray, trends and fables."
      tabs={contentTabs}
      active={active}
    >
      {active === 'cards' ? <PageTabs tabs={quoteTabs} active={section} /> : null}
      {body}
    </DashPage>
  )
}
