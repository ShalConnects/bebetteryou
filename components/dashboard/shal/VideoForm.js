'use client'

import { useState } from 'react'
import Link from 'next/link'
import { DashError, fieldClass } from '@/components/dashboard/ui'
import { copy } from '@/components/dashboard/FableBoard'
import { toast } from '@/components/dashboard/toast'
import { Button } from '@/components/ui/button'
import { usePanel } from '@/components/ui/sheet'
import { STAGES, VIDEO_TASKS, videoPosts } from '@/libs/shal-content/plan'

const field = `w-full ${fieldClass}`
/** Bangladesh wall time ("2027-01-02T20:00") ↔ ISO instant. */
const toLocal = (iso) => (iso ? new Date(Date.parse(iso) + 6 * 36e5).toISOString().slice(0, 16) : '')
const toIso = (local) => (local ? new Date(`${local}:00+06:00`).toISOString() : null)
const usTime = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

/** Adds a video (`day` pre-fills 8 pm that day) or edits `video`, in the side panel. */
export default function VideoForm({ video, day }) {
  const [v, setV] = useState(video || { title: '', stage: 'script', link: '', description: '', tags: '', comment: '', done: {}, publishAt: day ? toIso(`${day}T20:00`) : null })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const { close } = usePanel()
  const set = (patch) => setV((old) => ({ ...old, ...patch }))

  async function send(body, message) {
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/shal-videos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Save failed')
      toast(message)
      close()
    } catch (e) {
      setError(e.message)
      setBusy(false)
    }
  }

  const textField = (key, label, rows) => (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <label htmlFor={`video-${key}`}>{label}</label>
        {v[key] ? (
          <Button size="sm" variant="ghost" onClick={() => copy(v[key], label)}>
            Copy
          </Button>
        ) : null}
      </div>
      <textarea id={`video-${key}`} rows={rows} value={v[key]} onChange={(e) => set({ [key]: e.target.value })} className={field} />
    </div>
  )

  return (
    <div className="space-y-4">
      <DashError>{error}</DashError>
      {textField('title', 'Title', 2)}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="block">Goes live (Bangladesh time)</span>
          <input type="datetime-local" value={toLocal(v.publishAt)} onChange={(e) => set({ publishAt: toIso(e.target.value) })} className={`${field} [color-scheme:dark]`} />
          <span className="block text-xs text-muted-foreground">{v.publishAt ? `${usTime.format(new Date(v.publishAt))} in New York` : 'Leave empty until you know the day.'}</span>
        </label>
        <label className="space-y-1">
          <span className="block">Stage</span>
          <select value={v.stage} onChange={(e) => set({ stage: e.target.value })} className={field}>
            {Object.entries(STAGES).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block space-y-1">
        <span className="block">YouTube link</span>
        <input type="url" value={v.link} onChange={(e) => set({ link: e.target.value })} placeholder="https://youtu.be/…" className={field} />
      </label>
      {textField('description', 'Description', 8)}
      {textField('tags', 'Tags', 2)}
      {textField('comment', 'Pinned comment', 3)}
      <div className="flex flex-wrap gap-4">
        {Object.entries(VIDEO_TASKS).map(([id, label]) => (
          <label key={id} className="flex items-center gap-2">
            <input type="checkbox" checked={Boolean(v.done[id])} onChange={(e) => set({ done: { ...v.done, [id]: e.target.checked } })} />
            {label}
          </label>
        ))}
      </div>
      {video && videoPosts(video).length ? (
        <div className="flex flex-wrap items-center gap-2">
          <span>Posts about it</span>
          {videoPosts(video).map(({ label, ...post }) => (
            <Button key={label} asChild size="sm" variant="outline">
              <Link href={`/dashboard/shal/post?${new URLSearchParams(post)}`}>{label}</Link>
            </Button>
          ))}
        </div>
      ) : null}
      <div className="flex gap-2">
        <Button disabled={busy || !v.title.trim()} onClick={() => send(v, 'Video saved')}>
          {busy ? 'Saving…' : 'Save'}
        </Button>
        {v.id ? (
          <Button variant="destructive" disabled={busy} onClick={() => confirm('Remove this video from the calendar?') && send({ action: 'delete', id: v.id }, 'Video removed')}>
            Remove
          </Button>
        ) : null}
      </div>
    </div>
  )
}
