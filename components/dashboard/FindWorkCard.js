'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { findWork } from '@/config/find-work'
import { postToday } from './today-api'

/** One click per place buyers post, plus a daily ✓ and streak, so the lead hunt becomes a habit. */
export default function FindWorkCard({ work }) {
  const [done, setDone] = useState(work.today)
  const [busy, setBusy] = useState(false)
  const streak = work.streak + (done && !work.today ? 1 : !done && work.today ? -1 : 0)
  const toggle = () => {
    setBusy(true)
    postToday({ action: 'work', done: !done })
      .then(() => setDone(!done))
      .finally(() => setBusy(false))
  }
  return (
    <div className="space-y-3 text-sm">
      <p className="text-muted-foreground">
        10–15 minutes a day. Open each, reply to anything that fits, then tick it off.
        {streak ? ` 🔥 ${streak} day${streak === 1 ? '' : 's'} in a row.` : ''}
      </p>
      <ul className="space-y-1.5">
        {findWork.map((l) => (
          <li key={l.url}>
            <a href={l.url} target="_blank" rel="noreferrer" className="hover:underline">
              {l.label} ↗
            </a>
          </li>
        ))}
      </ul>
      <Button size="sm" variant={done ? 'outline' : 'default'} disabled={busy} onClick={toggle}>
        {done ? 'Done today · undo' : '✓ Done for today'}
      </Button>
    </div>
  )
}
