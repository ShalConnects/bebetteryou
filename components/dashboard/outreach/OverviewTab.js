import { DashPanel, Stat } from '@/components/dashboard/ui'
import { percent } from '@/components/dashboard/outreach/parts'

export default function OverviewTab({ ofSent, preview, run, status }) {
  return (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7">
            <Stat label="Valid on list" value={status.valid} hint={status.listMissing ? 'No list yet' : null} />
            <Stat label="Remaining" value={status.remaining} hint={`${status.sentTotal?.toLocaleString() ?? 0} sent so far`} />
            <Stat label="Sent today" value={`${status.usedToday}/${status.cap}`} hint={`${status.roomToday} left`} />
            <Stat label="Replies" value={status.replied ?? 0} hint={ofSent(status.replied)} />
            <Stat label="Unsubscribed" value={status.unsubscribed} hint={ofSent(status.unsubscribed)} />
            <Stat label="Bounces" value={status.bounced ?? 0} hint={ofSent(status.bounced)} />
            <Stat label="Complaints" value={status.complained ?? 0} hint={ofSent(status.complained)} />
          </div>
          {status.health?.paused ? (
            <div className="space-y-2 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-red-300">
              <p className="font-medium">Sending paused: {percent(status.health.rate)} bounced</p>
              <p>
                {status.health.bad} of the last {status.health.window} emails bounced or were marked as spam. Pre-clean list (Tools) restarts
                sending at 30 a day, but only a fresher list fixes dead mailboxes.
                {status.bounceReasons?.length ? ` Reasons: ${status.bounceReasons.map((r) => `${r.reason} (${r.count})`).join(' · ')}.` : ''}
              </p>
              <button
                type="button"
                className="btn"
                onClick={() => window.confirm('Resume daily sending? More bounces can get the Resend account suspended.') && run('resume')}
              >
                Resume sending
              </button>
            </div>
          ) : null}
          {preview ? (
            <DashPanel title={`Next batch (${preview.batchSize})`} description="HTML + plain-text dry-run preview.">
              <p className="text-sm font-medium text-foreground">{preview.subject}</p>
              {preview.html ? (
                <iframe
                  title="Outreach email preview"
                  srcDoc={preview.html}
                  className="mt-3 h-[520px] w-full rounded-md border border-border bg-[#070b14]"
                  sandbox=""
                />
              ) : null}
              <pre className="mt-3 max-h-40 overflow-auto whitespace-pre-wrap rounded-md bg-muted p-3 text-xs text-muted-foreground">
                {preview.text}
              </pre>
            </DashPanel>
          ) : null}
        </>
  )
}
