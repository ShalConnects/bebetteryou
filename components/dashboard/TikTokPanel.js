'use client'

import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/dashboard/toast'
import { isScheduled } from '@/libs/fables/plan'
import { both, copy, save } from './FableBoard'

/** TikTok posts itself through Zernio (`auto`); without it, go by hand: download, copy the caption, schedule it in TikTok Studio, then mark it here. Rows come from `tiktokBoard`. */
export default function TikTokPanel({ rows: initial, auto = false }) {
  const [rows, setRows] = useState(initial)
  const [busy, setBusy] = useState('')
  const later = (r) => isScheduled({ id: 'tiktok', ok: true, at: r.at })
  const run = (row, patch, marked, message) => {
    setBusy(row.key)
    return save(row.key, patch)
      .then(
        () => {
          setRows((all) => all.map((r) => (r.key === row.key ? { ...r, marked } : r)))
          if (message) toast(message)
        },
        (e) => toast(e.message)
      )
      .finally(() => setBusy(''))
  }
  const mark = (row, at) => run(row, { tiktok: at }, Boolean(at))
  const schedule = (row) => run(row, { tiktokPost: { at: row.at, caption: row.caption } }, true, 'Scheduled on TikTok')
  const groups = [
    ['To schedule', rows.filter((r) => !r.marked)],
    ['Scheduled', rows.filter((r) => r.marked && later(r))],
    ['Posted', rows.filter((r) => r.marked && !later(r))],
  ]

  return (
    <div className="space-y-6">
      {groups.map(([name, list]) => (
        <details key={name} open={name !== 'Posted'} className="space-y-3">
          <summary className="cursor-pointer text-sm text-paper">
            {name} <span className="text-muted-foreground">({list.length})</span>
          </summary>
          <ul className="space-y-3">
            {list.map((r) => (
              <li key={r.key} className="space-y-2 border border-line p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm text-paper">
                    Short {r.n} · {r.title}
                  </p>
                  <Badge variant={r.marked ? 'default' : 'muted'}>{r.marked ? 'Marked' : 'Not scheduled'}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">{r.at ? both(r.at) : 'Time not saved'}</p>
                <div className="flex flex-wrap gap-2">
                  {r.marked ? (
                    <Button size="sm" variant="outline" disabled={busy === r.key} onClick={() => mark(r, null)}>
                      Undo
                    </Button>
                  ) : (
                    <>
                      {auto && r.at ? (
                        <Button size="sm" disabled={busy === r.key} onClick={() => schedule(r)}>
                          Schedule on TikTok
                        </Button>
                      ) : null}
                      <Button size="sm" variant="outline" asChild>
                        <a href={`${r.videoUrl}?download=1`}>Download</a>
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => copy(r.caption, 'Caption')}>
                        Copy caption
                      </Button>
                      <Button size="sm" variant={auto ? 'outline' : 'default'} disabled={busy === r.key} onClick={() => mark(r, r.at)}>
                        Mark scheduled
                      </Button>
                    </>
                  )}
                </div>
              </li>
            ))}
            {list.length ? null : <li className="text-sm text-muted-foreground">Nothing here.</li>}
          </ul>
        </details>
      ))}
    </div>
  )
}
