import { useState } from 'react'
import { DashPanel } from '@/components/dashboard/ui'
import { SendProgressBar, estimateSendSeconds, formatDuration, percent } from '@/components/dashboard/outreach/parts'

/** Sends the personal email for any site to your own inbox, to see exactly what a prospect would get. */
function TryOnSite({ busy, run }) {
  const [domain, setDomain] = useState('')
  const [to, setTo] = useState('')
  const [sent, setSent] = useState(null)
  const [agency, setAgency] = useState(false)
  return (
    <DashPanel title="Try the email on a site" description="Reads the site like a real send would, then mails the result to you. Takes up to a minute.">
      <div className="flex flex-wrap gap-2">
        <input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="Site, e.g. balanze.cash" />
        <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="Send to (your email)" type="email" />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={agency} onChange={(e) => setAgency(e.target.checked)} /> Agency version
        </label>
        <button type="button" className="btn" disabled={Boolean(busy) || !domain || !to} onClick={async () => setSent(await run('try', { domain, to, agency }))}>
          {busy === 'try' ? 'Reading the site…' : 'Send test'}
        </button>
      </div>
      {sent?.text ? (
        <pre className="mt-3 whitespace-pre-wrap rounded-md border border-border p-3 text-sm">{`Subject: ${sent.subject}\n\n${sent.text}`}</pre>
      ) : null}
    </DashPanel>
  )
}

/** Looks for a current address on each waiting business's own website, 200 at a time. */
function FindSiteEmails({ busy, run }) {
  const [found, setFound] = useState(null)
  return (
    <DashPanel title="Find emails on their websites" description="Opens the next 200 waiting businesses' websites and looks for an email address there. Only saves what it finds; nothing is sent. Takes up to 4 minutes.">
      <button type="button" disabled={Boolean(busy)} onClick={async () => setFound(await run('find-emails'))} className="btn btn-outline">
        {busy === 'find-emails' ? 'Reading websites…' : 'Check the next 200'}
      </button>
      {found?.results ? (
        <p className="mt-3 text-sm">
          {found.same} same as ours · {found.different} different · {found.none} no email shown · {found.closed} would not open · {found.left.toLocaleString()} left
        </p>
      ) : null}
    </DashPanel>
  )
}

export default function ToolsTab({ busy, confirmedOptIn, contacts, csv, error, fileName, importMode, load, onFile, run, sendProgress, setConfirmedOptIn, setCsv, setError, setImportMode, setUnsubEmail, status, unsubEmail }) {
  return (
        <>
          <DashPanel
            title="Import list"
            description="CSV with email column or one email per line. Merge keeps existing contacts; Replace wipes the contact list first (sent/unsub history kept)."
          >
            <div className="flex flex-wrap items-center gap-3">
              <label className="btn btn-outline cursor-pointer">
                Choose CSV
                <input type="file" accept=".csv,text/csv,text/plain" className="hidden" onChange={onFile} />
              </label>
              {fileName ? <span className="text-sm text-muted-foreground">{fileName}</span> : null}
            </div>
            <textarea
              value={csv}
              onChange={(e) => setCsv(e.target.value)}
              rows={8}
              placeholder={'name,email\nAda,ada@example.com'}
              className="mt-3 w-full"
            />
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-muted-foreground">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="importMode"
                  checked={importMode === 'merge'}
                  onChange={() => setImportMode('merge')}
                />
                Merge (safe default)
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="importMode" checked={importMode === 'agency'} onChange={() => setImportMode('agency')} />
                Merge as agencies (white-label pitch)
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  name="importMode"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                />
                Replace entire list
              </label>
            </div>
            <label className="mt-3 flex items-start gap-2 text-sm text-muted-foreground">
              <input
                type="checkbox"
                checked={confirmedOptIn}
                onChange={(e) => setConfirmedOptIn(e.target.checked)}
                className="mt-1"
              />
              {importMode === 'agency'
                ? 'These are business addresses the agencies publish themselves (B2B). Every email names who sent it and how to opt out.'
                : 'I confirm every address opted in for ShalConnects marketing on the old site.'}
            </label>
            <button
              type="button"
              disabled={Boolean(busy) || !confirmedOptIn}
              onClick={() => {
                if (
                  importMode === 'replace' &&
                  !window.confirm('Replace will delete all outreach contacts, then import this CSV. Continue?')
                ) {
                  return
                }
                run('import', { csv, confirmedOptIn: true, mode: importMode })
              }}
              className="btn mt-3"
            >
              {busy === 'import' ? 'Importing…' : { replace: 'Replace list', agency: 'Import agencies' }[importMode] || 'Merge import'}
            </button>
          </DashPanel>

          <DashPanel
            title="Pre-clean list"
            description="Fixes typo domains (.con → .com), deletes throwaway addresses and skips personal mailboxes (Gmail, Hotmail, old ISP accounts). Free, and restarts the bounce check."
          >
            <button type="button" disabled={Boolean(busy)} onClick={() => run('clean')} className="btn btn-outline">
              {busy === 'clean' ? 'Cleaning…' : 'Pre-clean list'}
            </button>
          </DashPanel>

          <DashPanel
            title="Website check"
            description="Opens each not-yet-mailed contact's website. Dead or parked sites are skipped for good (they usually mean a dead mailbox); live ones get the store or website version of the email. Runs in the background; refresh to see progress."
          >
            {status.sites ? (
              <p className="mb-3 text-sm">
                {status.sites.live.toLocaleString()} live · {status.sites.down.toLocaleString()} down · {status.sites.unchecked.toLocaleString()} not checked yet
              </p>
            ) : null}
            {status.verify?.on ? (
              <p className="mb-3 text-sm">
                Email check (Reoon): {status.verify.safe} passed · {status.verify.dead} dead · {status.verify.today} checked today
              </p>
            ) : null}
            <button type="button" disabled={Boolean(busy)} onClick={() => run('scan')} className="btn btn-outline">
              {busy === 'scan' ? 'Starting…' : 'Check all websites'}
            </button>
          </DashPanel>

          <FindSiteEmails busy={busy} run={run} />

          <TryOnSite busy={busy} run={run} />

          <DashPanel title="Send" description="Self-test → hello@shalconnects.com. Send uses today’s remaining room.">
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={Boolean(busy)} onClick={() => run('self')} className="btn btn-outline">
                {busy === 'self' ? 'Sending…' : 'Send self-test'}
              </button>
              <button
                type="button"
                disabled={Boolean(busy) || !status?.roomToday}
                onClick={() => {
                  const n = status?.roomToday || 0
                  const eta = formatDuration(estimateSendSeconds(n))
                  const paused = Boolean(status?.health?.paused)
                  const warn = paused
                    ? `Sending is paused: ${percent(status.health.rate)} of recent emails bounced. More bounces can get the Resend account suspended.\n\n`
                    : ''
                  if (!window.confirm(`${warn}Send up to ${n} ShalConnects emails now?\nEstimated time: about ${eta}.`)) {
                    return
                  }
                  run('send', { force: paused })
                }}
                className="btn"
              >
                {busy === 'send'
                  ? sendProgress?.phase === 'preparing'
                    ? 'Preparing…'
                    : `Sending ${sendProgress?.done ?? 0}/${sendProgress?.total || status?.roomToday || 0}…`
                  : `Send today (${status?.roomToday ?? 0})`}
              </button>
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={() => load().catch((e) => setError(e.message))}
                className="btn btn-outline"
              >
                Refresh
              </button>
            </div>
            {status?.roomToday && busy !== 'send' ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Full run of {status.roomToday}: about {formatDuration(estimateSendSeconds(status.roomToday))}
              </p>
            ) : null}
            {busy === 'send' || sendProgress?.active || sendProgress?.phase === 'sending' ? (
              <SendProgressBar progress={sendProgress} />
            ) : null}
            {sendProgress?.phase === 'done' && sendProgress?.total > 0 && busy !== 'send' ? (
              <p className="mt-3 text-sm text-primary">
                Last run finished: {sendProgress.done}/{sendProgress.total} sent
                {sendProgress.finishedAt
                  ? ` · ${String(sendProgress.finishedAt).slice(0, 19).replace('T', ' ')}`
                  : ''}
              </p>
            ) : null}
            {sendProgress?.phase === 'error' && busy !== 'send' ? (
              <p className="mt-3 text-sm text-destructive">
                Last run stopped at {sendProgress.done}/{sendProgress.total}
                {sendProgress.lastError ? `: ${sendProgress.lastError}` : ''}
              </p>
            ) : null}
          </DashPanel>

          <DashPanel
            title="Manual unsubscribe"
            description="Stops future outreach. Same list used when someone replies unsubscribe, or after bounce/complaint."
          >
            <div className="flex flex-wrap gap-2">
              <input
                type="email"
                value={unsubEmail}
                onChange={(e) => setUnsubEmail(e.target.value)}
                placeholder="email@example.com"
                className="min-w-[220px] flex-1"
              />
              <button
                type="button"
                disabled={Boolean(busy) || !unsubEmail.trim()}
                onClick={() => run('unsubscribe', { email: unsubEmail.trim() })}
                className="btn btn-danger"
              >
                {busy === 'unsubscribe' ? 'Saving…' : 'Unsubscribe'}
              </button>
            </div>
          </DashPanel>
          <DashPanel title="Sender setup" description="ShalConnects Resend only — never BeBetterYou quote mail. Storage: MongoDB.">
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
        </>
  )
}
