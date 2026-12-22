'use client'

import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/dashboard/toast'
import { isScheduled } from '@/libs/fables/plan'
import { both, copy, save } from './FableBoard'

/** TikTok goes up by hand: download, copy the caption, schedule it in TikTok Studio, then mark it here. Rows come from `tiktokBoard`. */
export default function TikTokPanel({ rows: initial }) {
  const [rows, setRows] = useState(initial)
  const later = (r) => isScheduled({ id: 'tiktok', ok: true, at: r.at })
  const mark = (row, at) =>
    save(row.key, { tiktok: at }).then(
      () => setRows((all) => all.map((r) => (r.key === row.key ? { ...r, marked: Boolean(at) } : r))),
      (e) => toast(e.message)
    )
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
                    <Button size="sm" variant="outline" onClick={() => mark(r, null)}>
                      Undo
                    </Button>
                  ) : (
                    <>
                      <Button size="sm" variant="outline" asChild>
                        <a href={`${r.videoUrl}?download=1`}>Download</a>
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => copy(r.caption, 'Caption')}>
                        Copy caption
                      </Button>
                      <Button size="sm" onClick={() => mark(r, r.at)}>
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
