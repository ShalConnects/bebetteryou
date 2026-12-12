'use client'

import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/dashboard/toast'
import { FABLE_TASKS, fableDescription, fableStatus, isLive } from '@/libs/fables/plan'
import { fieldClass } from './ui'

const field = `w-full ${fieldClass}`
const LABELS = { comment: 'Pin comment', description: 'Update description', srt: 'Upload .srt', playlist: 'Add to playlist' }
const when = (iso, timeZone) =>
  new Date(iso).toLocaleString('en-US', { timeZone, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
const both = (iso) => `${when(iso, 'America/New_York')} ET · ${when(iso, 'Asia/Dhaka')} BD`

async function save(key, patch) {
  const res = await fetch('/api/fables', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key, ...patch }) })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'Save failed')
  return data.task
}

function copy(text, what) {
  navigator.clipboard.writeText(text).then(() => toast(`${what} copied`), () => toast('Copy failed'))
}

/** One long fable: status, link, and the go-live checklist with copy buttons. */
export function FableRow({ fable, data, tasks }) {
  const key = `fable-${fable.n}`
  const [task, setTask] = useState(tasks[key] || { link: '', done: {} })
  const [link, setLink] = useState(task.link)
  const live = isLive(fable.liveAt)
  const [variant, label] = fableStatus(fable, task)
  const crossPosts = fable.liveAt >= data.crossPostFrom
  const links = Object.fromEntries(data.fables.map((f) => [f.n, f.n === fable.n ? task.link : tasks[`fable-${f.n}`]?.link]))

  const update = (patch, msg) =>
    save(key, patch).then((t) => (setTask(t), msg && toast(msg)), (e) => toast(e.message))

  return (
    <li id={key} className="scroll-mt-4 space-y-3 border border-line p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-paper">
          #{fable.n} {fable.emoji} {fable.name} <span className="text-muted-foreground">· {both(fable.liveAt)}</span>
        </p>
        <span className="flex gap-2">
          {crossPosts && <Badge variant={task.videoUrl ? 'default' : 'warn'}>{task.videoUrl ? 'Video uploaded' : 'Not uploaded'}</Badge>}
          <Badge variant={variant}>{label}</Badge>
        </span>
      </div>
      <div className="flex gap-2">
        <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="YouTube link (paste once)" className={field} />
        <Button size="sm" variant="outline" onClick={() => update({ link: link.trim() }, 'Link saved')}>
          Save
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => copy(fable.title, 'Title')}>Copy title</Button>
        <Button size="sm" variant="outline" onClick={() => copy(fableDescription(fable, data, links), 'Description')}>Copy description</Button>
        <Button size="sm" variant="outline" onClick={() => copy(fable.comment, 'Comment')}>Copy comment</Button>
      </div>
      <div className="flex flex-wrap gap-4">
        {FABLE_TASKS.map((id) => (
          <label key={id} className={`flex items-center gap-2 text-sm ${live ? 'text-paper' : 'text-muted-foreground'}`}>
            <input type="checkbox" checked={Boolean(task.done[id])} onChange={(e) => update({ done: { [id]: e.target.checked } })} />
            {LABELS[id]}
          </label>
        ))}
      </div>
    </li>
  )
}
