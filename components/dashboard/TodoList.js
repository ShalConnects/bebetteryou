import { CircleCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import IgnoreButton from '@/components/dashboard/IgnoreButton'
import OpenInPanel from '@/components/dashboard/OpenInPanel'
import { UNPLAN } from '@/libs/yt-trends/plan'

/** Today's hand-work, earliest first; each row opens its `editor` in the side panel. */
export default function TodoList({ items, editor }) {
  if (!items.length) {
    return (
      <p className="flex items-center gap-2 text-muted-foreground">
        <CircleCheck className="size-4 text-primary" aria-hidden /> Nothing for you today.
      </p>
    )
  }

  return (
    <ul className="divide-y divide-border">
      {items.map(({ id, when, text, editor: kind, item }) => {
        const row = (
          <span className="flex items-center gap-3">
            <Badge variant={when === 'Now' ? 'warn' : 'muted'} className="w-20 shrink-0 justify-center">
              {when}
            </Badge>
            <span className="min-w-0">{text}</span>
          </span>
        )
        return (
          <li key={id} className="flex items-center gap-2 py-2.5">
            <div className="min-w-0 flex-1">
              {kind ? (
                <OpenInPanel title={text} summary={row} className="hover:text-foreground">
                  <ul>{editor[kind](item)}</ul>
                </OpenInPanel>
              ) : (
                row
              )}
            </div>
            {kind === 'chat' ? <IgnoreButton endpoint="/api/ideas" body={{ id: item.id, ...UNPLAN }} label="Take off the plan" /> : null}
          </li>
        )
      })}
    </ul>
  )
}
