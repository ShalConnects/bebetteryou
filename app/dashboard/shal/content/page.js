import Link from 'next/link'
import PanelButton from '@/components/dashboard/PanelButton'
import TodoList from '@/components/dashboard/TodoList'
import ContentCalendar, { ContentRow } from '@/components/dashboard/shal/ContentCalendar'
import PostDetail from '@/components/dashboard/shal/PostDetail'
import VideoForm from '@/components/dashboard/shal/VideoForm'
import { DashError, DashPage, DashPanel } from '@/components/dashboard/ui'
import { Button } from '@/components/ui/button'
import { requireAdminPage } from '@/libs/dashboard-auth'
import { formatScheduleWhen } from '@/libs/dashboard-ops'
import { calendarDays, contentByDay, contentHistory, contentTodos, videoBadge } from '@/libs/shal-content/plan'
import { listVideos } from '@/libs/shal-content/store'
import { checkYoutube } from '@/libs/shal-content/youtube'
import { calendarPosts } from '@/libs/shal-social/run'

export const metadata = { title: 'ShalConnects Content' }
export const dynamic = 'force-dynamic'

const editor = {
  video: (video) => <VideoForm video={video} />,
  post: (post) => <PostDetail post={post} />,
}

const POST_LINKS = { 'New post': '/dashboard/shal/post', Drafts: '/dashboard/shal/post#drafts', Accounts: '/dashboard/shal/post#accounts' }
const HISTORY_SHOWN = 10
const historyRow = (row) => <ContentRow key={row.item.id} {...row} note={formatScheduleWhen(row.at)} editor={editor} />

/** Every ShalConnects post and video on one calendar, with what needs a hand above it. */
export default async function ShalContent({ searchParams }) {
  await requireAdminPage()
  const past = Boolean((await searchParams)?.past)
  let content
  try {
    const [videos, posts] = await Promise.all([listVideos().then(checkYoutube), calendarPosts()])
    content = { videos, posts }
  } catch (error) {
    return (
      <DashPage title="Content">
        <DashError>{error.message}</DashError>
      </DashPage>
    )
  }
  const byDay = contentByDay(content)
  const history = contentHistory(content)
  const older = history.slice(HISTORY_SHOWN)

  return (
    <DashPage title="Content" description="All your posts and videos in one place.">
      <DashPanel title="Your to-do" description="Only what needs your hand. Scheduled posts go out by themselves.">
        <TodoList items={contentTodos(content)} editor={editor} />
      </DashPanel>
      <DashPanel
        title="Calendar"
        description="Click anything to open it."
        action={
          <div className="flex flex-wrap justify-end gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href={past ? '/dashboard/shal/content' : '/dashboard/shal/content?past=1'}>{past ? 'Hide past days' : '◀ Last 14 days'}</Link>
            </Button>
            {Object.entries(POST_LINKS).map(([label, href]) => (
              <Button key={label} asChild variant="outline" size="sm">
                <Link href={href}>{label}</Link>
              </Button>
            ))}
            <PanelButton id="video" label="Add video">
              <VideoForm />
            </PanelButton>
          </div>
        }
      >
        <ContentCalendar days={calendarDays(byDay, past)} byDay={byDay} editor={editor} />
      </DashPanel>
      <DashPanel title="All videos" description="Videos without a date come first.">
        {content.videos.map((v) => (
          <ContentRow key={v.id} kind="video" text={v.title} note={v.publishAt ? formatScheduleWhen(v.publishAt) : 'Not scheduled'} badge={videoBadge(v)} item={v} editor={editor} />
        ))}
        {content.videos.length ? null : <p className="text-muted-foreground">No videos yet. Add the first one above.</p>}
      </DashPanel>
      <DashPanel title="History" description="What went out and what failed, newest first.">
        {history.slice(0, HISTORY_SHOWN).map(historyRow)}
        {older.length ? (
          <details>
            <summary className="cursor-pointer py-2 text-sm text-muted-foreground">Show {older.length} more</summary>
            {older.map(historyRow)}
          </details>
        ) : null}
        {history.length ? null : <p className="text-muted-foreground">Nothing has gone out yet.</p>}
      </DashPanel>
    </DashPage>
  )
}
