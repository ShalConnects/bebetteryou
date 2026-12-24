import Link from 'next/link'
import { Clapperboard, Send } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import OpenInPanel from '@/components/dashboard/OpenInPanel'
import VideoForm from '@/components/dashboard/shal/VideoForm'
import { adminDay } from '@/libs/dashboard-ops'
import { cn } from '@/libs/cn'

const ICONS = { video: Clapperboard, post: Send }
const add = 'text-xs text-muted-foreground hover:text-foreground'

/** A video or post: icon, text and status; opens its `editor[kind]` in the side panel. */
export function ContentRow({ kind, text, badge: [variant, label], item, note, editor }) {
  const Icon = ICONS[kind]
  return (
    <OpenInPanel
      title={kind === 'video' ? 'Video' : 'Post'}
      className="border-t border-border pt-2 text-xs hover:opacity-80"
      summary={
        <span className="flex items-start gap-2">
          <Icon aria-hidden className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 text-foreground">{text}</span>
            {note ? <span className="text-muted-foreground">{note}</span> : null}
          </span>
          <Badge variant={variant} className="shrink-0">
            {label}
          </Badge>
        </span>
      }
    >
      {editor[kind](item)}
    </OpenInPanel>
  )
}

/** One card per day with its videos and posts; today and later days can take a new post or video. */
export default function ContentCalendar({ days, byDay, editor }) {
  const today = adminDay(Date.now())
  return (
    <ol className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      {days.map(({ key, label }) => (
        <li key={key} className={cn('flex flex-col gap-2 rounded-lg border border-border bg-card p-3', key === today && 'ring-1 ring-primary/60', key < today && 'opacity-70')}>
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">{key === today ? `Today · ${label}` : label}</span>
            {key >= today ? (
              <span className="flex gap-3">
                <Link href={`/dashboard/shal/post?date=${key}`} className={add}>
                  + Post
                </Link>
                <OpenInPanel title="Add video" summary="+ Video" className={cn(add, 'w-auto')}>
                  <VideoForm day={key} />
                </OpenInPanel>
              </span>
            ) : null}
          </div>
          {(byDay[key] || []).map((row) => (
            <ContentRow key={row.item.id} {...row} editor={editor} />
          ))}
          {byDay[key] ? null : <p className="border-t border-border pt-2 text-xs text-muted-foreground opacity-60">Nothing planned</p>}
        </li>
      ))}
    </ol>
  )
}
