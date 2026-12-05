'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'

const GOAL = 3

/** Gym check-in for today with an optional one-line note; the server page re-reads after each save. */
export default function GymCard({ today, weeks, recent }) {
  const router = useRouter()
  const [note, setNote] = useState(today?.note || '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function save(value) {
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/shal-today', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ note: value }) })
      if (!res.ok) throw new Error((await res.json()).error || 'Save failed')
      router.refresh()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3 text-sm">
      <p>
        This week <strong>{weeks[0]}/{GOAL}</strong>
        <span className="text-muted-foreground"> · before: {weeks.slice(1).map((n) => `${n}/${GOAL}`).join(' · ')}</span>
      </p>
      <div className="flex gap-2">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Note (optional), e.g. Chest, bench 50kg × 8"
          maxLength={200}
          className="w-full rounded-md border border-border bg-background px-3 py-2"
        />
        <Button disabled={busy} onClick={() => save(note)}>{today ? 'Update' : '✓ Done'}</Button>
      </div>
      {today ? (
        <button type="button" disabled={busy} onClick={() => save(null)} className="text-xs text-muted-foreground underline">
          Checked in today · undo
        </button>
      ) : null}
      {error ? <p className="text-destructive">{error}</p> : null}
      {recent.length ? (
        <ul className="space-y-1 text-muted-foreground">
          {recent.map((g) => (
            <li key={g.date}>
              {g.date} · {g.note || 'done'}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
