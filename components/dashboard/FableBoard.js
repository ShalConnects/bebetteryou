'use client'

import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/dashboard/toast'
import { fableDescription, isLive } from '@/libs/fables/plan'

const field = 'w-full border border-line bg-ink px-3 py-2 text-sm text-paper outline-none focus:border-paper/40'
const TASKS = [
  ['comment', 'Pin comment'],
  ['description', 'Update description'],
  ['srt', 'Upload .srt'],
  ['playlist', 'Add to playlist'],
]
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
function FableRow({ fable, data, tasks, setTask }) {
  const key = `fable-${fable.n}`
  const task = tasks[key] || { link: '', done: {} }
  const [link, setLink] = useState(task.link)
  const live = isLive(fable.liveAt)
  const left = TASKS.filter(([id]) => !task.done[id]).length
  const links = Object.fromEntries(data.fables.map((f) => [f.n, tasks[`fable-${f.n}`]?.link]))

  const update = (patch, msg) =>
    save(key, patch).then((t) => (setTask(key, t), msg && toast(msg)), (e) => toast(e.message))

  return (
    <li className="space-y-3 border border-line p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-paper">
          #{fable.n} {fable.emoji} {fable.name} <span className="text-muted-foreground">· {both(fable.liveAt)}</span>
        </p>
        <Badge variant={!live ? 'muted' : left ? 'warn' : 'default'}>{!live ? 'Scheduled' : left ? `Live · ${left} to do` : 'Done'}</Badge>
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
        {TASKS.map(([id, label]) => (
          <label key={id} className={`flex items-center gap-2 text-sm ${live ? 'text-paper' : 'text-muted-foreground'}`}>
            <input type="checkbox" checked={Boolean(task.done[id])} onChange={(e) => update({ done: { [id]: e.target.checked } })} />
            {label}
          </label>
        ))}
      </div>
    </li>
  )
}

/** Long fables (reminders) and fable Shorts (uploaded scheduled by `npm run fable-shorts`). */
export default function FableBoard({ data, shorts, tasks: initial }) {
  const [tasks, setTasks] = useState(initial)
  const setTask = (key, t) => setTasks((all) => ({ ...all, [key]: t }))
  const name = Object.fromEntries(data.fables.map((f) => [f.n, f.name]))
  const due = data.fables.filter((f) => isLive(f.liveAt) && TASKS.some(([id]) => !tasks[`fable-${f.n}`]?.done?.[id]))

  return (
    <div className="space-y-6">
      {due.length ? (
        <p className="border border-amber-400/40 p-3 text-sm text-paper">
          Needs your attention: {due.map((f) => `#${f.n} ${f.name}`).join(', ')}
        </p>
      ) : null}
      <ul className="space-y-3">
        {data.fables.map((f) => (
          <FableRow key={f.n} fable={f} data={data} tasks={tasks} setTask={setTask} />
        ))}
      </ul>
      <div className="space-y-2">
        <p className="text-sm text-paper">Fable Shorts · Tue/Thu/Sun 6 pm ET · upload with <code>npm run fable-shorts</code></p>
        <ul className="divide-y divide-line border border-line">
          {shorts.map((s) => {
            const up = tasks[`short-${s.n}`]?.link
            const parent = tasks[`fable-${s.parent}`]?.link
            const status = !up ? (parent ? 'Ready to upload' : 'Waiting for fable link') : isLive(s.publishAt) ? 'Live' : 'Scheduled'
            return (
              <li key={s.n} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
                <span className="text-paper">
                  {s.n}. {s.title} <span className="text-muted-foreground">· {name[s.parent]} · {both(s.publishAt)}</span>
                </span>
                {up ? (
                  <a href={up} target="_blank" rel="noreferrer">
                    <Badge>{status}</Badge>
                  </a>
                ) : (
                  <Badge variant="muted">{status}</Badge>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
