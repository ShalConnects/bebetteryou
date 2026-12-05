'use client'

import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/dashboard/toast'
import SocialFix from './SocialFix'

const field = 'w-full border border-line bg-ink px-3 py-2 text-sm text-paper outline-none focus:border-paper/40'
const tone = { draft: 'warn', approved: 'default', posted: 'default', skipped: 'muted', expired: 'muted' }
const label = { draft: 'Needs approval', approved: 'Approved — posts 11 pm', posted: 'Posted', skipped: 'Skipped', expired: 'Expired' }
const day = (date) => new Date(`${date}T12:00:00Z`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })

/** POST a trend action; returns the API's `trend` result or toasts the error. */
async function send(body) {
  const res = await fetch('/api/social/post', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ trend: true, ...body }),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Failed')
  return data.trend
}

function TrendItem({ item, today }) {
  const [row, setRow] = useState(item)
  const [busy, setBusy] = useState(false)
  /** Only send text you typed, so a stale page never overwrites a newer draft. */
  const [edited, setEdited] = useState(false)
  const open = row.date === today && !['posted'].includes(row.status)
  /** A day that ended without the card going out. */
  const status = row.date < today && ['draft', 'approved'].includes(row.status) ? 'expired' : row.status
  const failed = (row.results || []).filter((r) => !r.ok)

  async function act(action) {
    setBusy(true)
    try {
      setRow({ ...row, ...(await send({ date: row.date, text: edited ? row.text : undefined, action })) })
      setEdited(false)
      toast({ approve: 'Approved', skip: 'Skipped', retry: 'Retried' }[action] || 'Saved')
    } catch (err) {
      toast(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function resend() {
    setBusy(true)
    try {
      const { sent, of } = await send({ date: row.date, action: 'resend' })
      toast(`Alert sent to ${sent} of ${of}`)
    } catch (err) {
      toast(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="grid gap-4 border border-line p-4 sm:grid-cols-[160px_1fr]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={row.src} alt="" className="w-full border border-line" />
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-paper">
            {day(row.date)} · trending on {row.source}: <span className="text-muted-foreground">{row.topic}</span> · #{row.hashtag}
          </p>
          <Badge variant={tone[status]}>{label[status]}</Badge>
        </div>
        <textarea rows={3} value={row.text} disabled={!open} onChange={(e) => {
            setRow({ ...row, text: e.target.value })
            setEdited(true)
          }} className={field} />
        {open ? (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled={busy} onClick={() => act('save')}>Save edit</Button>
            <Button size="sm" disabled={busy} onClick={() => act('approve')}>{busy ? 'Saving…' : 'Approve'}</Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => act('skip')}>Skip</Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={resend}>Resend alert</Button>
          </div>
        ) : null}
        {failed.map((r) => (
          <div key={r.id}>
            <p className="text-xs text-red-400">
              {r.id}: {r.error}
            </p>
            <SocialFix network={r.id} error={r.error} />
          </div>
        ))}
        {row.status === 'posted' && failed.length ? (
          <Button size="sm" variant="outline" disabled={busy} onClick={() => act('retry')}>
            {busy ? 'Retrying…' : `Retry ${failed.length} failed`}
          </Button>
        ) : null}
      </div>
    </li>
  )
}

export default function TrendBoard({ rows, today, alerts }) {
  const [people, setPeople] = useState(alerts)
  const [items, setItems] = useState(rows)
  const [drafting, setDrafting] = useState(false)

  async function draft() {
    setDrafting(true)
    try {
      const row = await send({ action: 'draft' })
      if (row.skipped) throw new Error(`No draft: ${row.reason}${row.tried ? ` (${row.tried.join('; ')})` : ''}`)
      setItems([row, ...items.filter((r) => r.date !== row.date)])
    } catch (err) {
      toast(err.message)
    } finally {
      setDrafting(false)
    }
  }

  /** `link` adds the newest person who messaged @BeBetterYouBot; `unlink` removes one. */
  async function alertsAction(action, id) {
    try {
      const out = await send({ action, id })
      setPeople(out.alerts)
      toast(action === 'link' ? `Alerts now also go to ${out.name}` : 'Removed from alerts')
    } catch (err) {
      toast(err.message)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span>{people.length ? 'Telegram alerts go to:' : 'No Telegram alerts yet.'}</span>
        {people.map((p) => (
          <span key={p.id} className="inline-flex items-center gap-1 border border-line px-2 py-0.5 text-paper">
            {p.name}
            <button type="button" aria-label={`Remove ${p.name}`} onClick={() => alertsAction('unlink', p.id)} className="text-muted-foreground hover:text-paper">
              ×
            </button>
          </span>
        ))}
        <button type="button" onClick={() => alertsAction('link')} className="underline">
          Add someone
        </button>
        <span className="text-xs">(they send @BeBetterYouBot a message first)</span>
      </div>
      {items[0]?.date !== today || ['draft', 'skipped'].includes(items[0]?.status) ? (
        <Button size="sm" variant="outline" disabled={drafting} onClick={draft}>
          {drafting ? 'Reading trends…' : items[0]?.date === today ? 'Redraft (new topic)' : 'Draft now'}
        </Button>
      ) : null}
      {items.length ? (
        <ul className="space-y-3">
          {items.map((row) => (
            <TrendItem key={`${row.date}-${row.src}`} item={row} today={today} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No trend cards yet. The first is drafted at 8 pm (not on Fridays).</p>
      )}
    </div>
  )
}
