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
            <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-red-300">
              Daily sending is paused: {status.health.bad} of the last {status.health.window} emails bounced or were
              marked as spam ({percent(status.health.rate)}). Check the bounce reasons below, drop the source they come
              from, then run Pre-clean list: the daily send restarts at 30 a day for a week. Send today asks before
              sending anyway.
              {status.bounceReasons?.length ? (
                <span className="mt-2 block text-xs">
                  Top bounce reasons: {status.bounceReasons.map((r) => `${r.reason} (${r.count})`).join(' · ')}
                </span>
              ) : null}
            </p>
          ) : null}
          <DashPanel title="Sender" description="ShalConnects Resend only — never BeBetterYou quote mail. Storage: MongoDB.">
            <p className="text-sm">
              From: <span className="text-foreground">{status.from}</span>
            </p>
            <p className="text-sm text-muted-foreground">
              API key: {status.hasResendKey ? 'set' : 'missing SHALCONNECTS_RESEND_API_KEY'}
            </p>
            <p className="text-sm text-muted-foreground">
              Bounce/complaint webhook:{' '}
              {status.hasWebhookSecret ? 'secret set' : 'missing SHALCONNECTS_RESEND_WEBHOOK_SECRET'}
            </p>
            <p className="text-sm text-muted-foreground">
              Daily cron (after social @ 14:00 UTC):{' '}
              {status.outreachCronEnabled
                ? 'on — up to daily cap auto-sent'
                : 'off — set SHALCONNECTS_OUTREACH_CRON=1 on Vercel'}
            </p>
            {status.webhookUrl ? (
              <p className="mt-2 break-all rounded-md bg-muted px-2 py-1.5 text-xs text-muted-foreground">
                Resend webhook URL: <span className="text-foreground">{status.webhookUrl}</span>
                <br />
                Events: email.bounced, email.complained
              </p>
            ) : null}
            {status.loadError ? <p className="text-sm text-destructive">{status.loadError}</p> : null}
          </DashPanel>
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
