import { Check } from 'lucide-react'
import { cheers } from '@/config/milestones'
import { stepKey } from '@/libs/milestones-plan'

const num = (n) => n.toLocaleString('en-US')
const day = (iso) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

/** One tracked number: where it is, the way to the next step, and every step passed with the day it was first seen. */
export default function MilestoneCard({ id, label, ladder, value, reached = [], next, pct = 0, dates }) {
  if (value == null) {
    return (
      <div className="space-y-1 border border-line p-4">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-sm text-muted-foreground">Not available right now. Check the connection in Settings.</p>
      </div>
    )
  }
  return (
    <div className="space-y-3 border border-line p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-display text-3xl tracking-wide text-foreground">{num(value)}</p>
      <div>
        <div className="h-2 overflow-hidden bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {next ? `${num(next - value)} to go until ${num(next)}` : 'Every step on this ladder is done. Time for a bigger one.'}
        </p>
      </div>
      <ul className="flex flex-wrap gap-2">
        {ladder.map((step) => {
          const done = reached.includes(step)
          const at = dates[stepKey(id, step)]
          return (
            <li key={step} title={done && at ? `First seen ${day(at)}` : undefined} className={`inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs ${done ? 'text-primary' : 'text-muted-foreground opacity-60'}`}>
              {done ? <Check className="size-3" aria-hidden /> : null}
              {num(step)}
            </li>
          )
        })}
      </ul>
      {reached.length ? <p className="text-xs text-muted-foreground">{cheers[(reached.length - 1) % cheers.length]}</p> : null}
    </div>
  )
}
