'use client'

import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/dashboard/toast'
import { FABLE_TASKS, fableDescription, fableStatus, fableTag, isLive } from '@/libs/fables/plan'
import { whoWinsStatus } from '@/libs/fables/whowins'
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

export function copy(text, what) {
  navigator.clipboard.writeText(text).then(() => toast(`${what} copied`), () => toast('Copy failed'))
}

/** A row's saved link and ticks, plus the function that saves a change. */
function useTask(key, initial) {
  const [task, setTask] = useState(initial || { link: '', done: {} })
  const update = (patch, msg) =>
    save(key, patch).then((t) => (setTask(t), msg && toast(msg)), (e) => toast(e.message))
  return [task, update]
}

function Checks({ labels, task, live, update }) {
  return (
    <div className="flex flex-wrap gap-4">
      {Object.entries(labels).map(([id, label]) => (
        <label key={id} className={`flex items-center gap-2 text-sm ${live ? 'text-paper' : 'text-muted-foreground'}`}>
          <input type="checkbox" checked={Boolean(task.done[id])} onChange={(e) => update({ done: { [id]: e.target.checked } })} />
          {label}
        </label>
      ))}
    </div>
  )
}

/** One "Who Wins?" Short: the video, its comment and the two go-live ticks. */
export function WhoWinsRow({ episode, tasks }) {
  const key = `whowins-${episode.n}`
  const [task, update] = useTask(key, tasks[key])
  const [variant, label] = whoWinsStatus(episode, task)

  return (
    <li id={key} className="scroll-mt-4 space-y-3 border border-line p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-paper">
          Discipline vs {episode.name} <span className="text-muted-foreground">· {both(episode.liveAt)}</span>
        </p>
        <Badge variant={variant}>{label}</Badge>
      </div>
      <p className="text-sm text-muted-foreground">{episode.comment}</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" asChild>
          <a href={episode.link} target="_blank" rel="noreferrer">Open video</a>
        </Button>
        <Button size="sm" variant="outline" onClick={() => copy(episode.comment, 'Comment')}>Copy comment</Button>
      </div>
      <Checks labels={{ comment: 'Comment posted', pin: 'Pinned' }} task={task} live={isLive(episode.liveAt)} update={update} />
    </li>
  )
}

/** One long fable: status, link, and the go-live checklist with copy buttons. */
export function FableRow({ fable, data, tasks }) {
  const key = `fable-${fable.n}`
  const [task, update] = useTask(key, tasks[key])
  const [link, setLink] = useState(task.link)
  const live = isLive(fable.liveAt)
  const [variant, label] = fableStatus(fable, task)
  const crossPosts = fable.liveAt >= data.crossPostFrom
  const links = Object.fromEntries(data.fables.map((f) => [f.n, f.n === fable.n ? task.link : tasks[`fable-${f.n}`]?.link]))

  return (
    <li id={key} className="scroll-mt-4 space-y-3 border border-line p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-paper">
          {fableTag(fable)} {fable.emoji} {fable.name} <span className="text-muted-foreground">· {both(fable.liveAt)}</span>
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
      <Checks labels={Object.fromEntries(FABLE_TASKS.map((id) => [id, LABELS[id]]))} task={task} live={live} update={update} />
    </li>
  )
}
