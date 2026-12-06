import { adminDay, adminDays } from '@/libs/dashboard-ops'
import { cn } from '@/libs/cn'

/**
 * The next 14 days, like the BeBetterYou calendar: scheduled posts sit on their day (they all go out in
 * the 8 pm Bangladesh run). Click a day to write a post for it, or a post to edit it.
 */
export default function PostCalendar({ posts, selected, onDay, onPost }) {
  const open = adminDays(14).filter(({ key }) => new Date(`${key}T14:00:00Z`) > new Date())
  const byDay = {}
  for (const p of posts) if (p.status === 'pending') (byDay[adminDay(p.runAt)] ||= []).push(p)
  return (
    <ol className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
      {open.map(({ key, label }) => (
        <li key={key}>
          <div
            role="button"
            tabIndex={0}
            onClick={() => onDay(key)}
            onKeyDown={(e) => e.key === 'Enter' && onDay(key)}
            className={cn(
              'flex h-full min-h-28 cursor-pointer flex-col gap-2 rounded-lg border border-border bg-card p-2 text-xs transition-colors hover:border-primary/50',
              key === selected && 'ring-1 ring-primary/60'
            )}
          >
            <span className="text-muted-foreground">{label}</span>
            {(byDay[key] || []).map((p) => (
              <button
                key={p.id}
                type="button"
                title="Edit this post"
                onClick={(e) => {
                  e.stopPropagation()
                  onPost(p.id)
                }}
                className="line-clamp-3 rounded-md bg-muted p-1.5 text-left text-foreground hover:bg-primary/15"
              >
                {p.text}
              </button>
            ))}
            {byDay[key] ? null : <span className="mt-auto text-muted-foreground/60">+ Write</span>}
          </div>
        </li>
      ))}
    </ol>
  )
}
