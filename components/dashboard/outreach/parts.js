import { DashPanel } from '@/components/dashboard/ui'

export const CONTACT_FILTERS = [
  ['all', 'All'],
  ['unsent', 'Not sent'],
  ['sent', 'Sent'],
  ['stopped', 'Unsubscribed'],
]

export const percent = (rate) => `${(rate * 100).toFixed(1)}%`

export function estimateSendSeconds(count) {
  const n = Math.max(0, Number(count) || 0)
  // ~0.9s API + default 200ms gap between sends
  return Math.ceil(n * 1.1)
}

export function formatDuration(totalSeconds) {
  const s = Math.max(0, Number(totalSeconds) || 0)
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  const rem = s % 60
  return rem ? `${m}m ${rem}s` : `${m}m`
}

export function SendProgressBar({ progress }) {
  if (!progress) return null
  const total = progress.total || 0
  const done = progress.done || 0
  const percent = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : progress.percent || 0
  const phaseLabel =
    progress.phase === 'preparing'
      ? 'Preparing list…'
      : progress.phase === 'error'
        ? 'Stopped'
        : progress.phase === 'done'
          ? 'Done'
          : 'Sending…'

  return (
    <div className="mt-4 rounded-md border border-border bg-muted/30 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-medium text-foreground">
          {phaseLabel} {total ? `${done} / ${total}` : ''}
        </span>
        <span className="text-muted-foreground">
          {progress.etaSeconds != null && progress.phase === 'sending'
            ? `~${formatDuration(progress.etaSeconds)} left`
            : progress.phase === 'preparing'
              ? 'Estimating…'
              : null}
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
      {progress.currentEmail ? (
        <p className="mt-2 truncate text-xs text-muted-foreground">Now: {progress.currentEmail}</p>
      ) : null}
      {progress.lastError ? <p className="mt-1 text-xs text-destructive">{progress.lastError}</p> : null}
    </div>
  )
}


export function StatusPill({ status, reason, replied }) {
  const styles =
    status === 'stopped'
      ? 'bg-destructive/10 text-destructive'
      : status === 'sent'
        ? 'bg-primary/10 text-primary'
        : 'bg-muted text-muted-foreground'
  const label = status === 'stopped' ? 'Unsubscribed' : replied ? 'Replied' : status === 'sent' ? 'Sent' : 'Not sent'
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${styles}`} title={reason || undefined}>
      {label}
    </span>
  )
}

export function EmailTable({ rows, empty, stacked = false }) {
  if (!rows?.length) return <p className="text-sm text-muted-foreground">{empty}</p>
  return (
    <ul className="divide-y divide-border text-sm">
      {rows.map((row, index) => (
        <li
          key={`${row.email}-${row.meta}-${index}`}
          className={stacked ? 'space-y-1 py-2.5' : 'flex justify-between gap-3 py-2'}
        >
          <span className={stacked ? 'break-all font-medium text-foreground' : 'truncate'}>
            {row.email}
          </span>
          <span className={stacked ? 'block text-xs leading-relaxed text-muted-foreground' : 'shrink-0 text-muted-foreground'}>
            {row.meta}
          </span>
        </li>
      ))}
    </ul>
  )
}
