'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { copy } from '@/components/dashboard/FableBoard'
import SharedOn from '@/components/dashboard/SharedOn'
import { toast } from '@/components/dashboard/toast'
import { ytTrends } from '@/config/yt-trends'
import { adminDay } from '@/libs/dashboard-ops'
import { nextFreeDay, UNPLAN, uploadKit } from '@/libs/yt-trends/plan'

const dayLabel = (day) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })

/** What to do after "Copy chat": make the video, upload it, paste the texts. */
function NextSteps({ kit }) {
  return (
    <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
      <li>Paste in Terminal on your Mac and press Enter. For another thumbnail headline, first add a line like “hook: MY SOUL IS PETTY”.</li>
      <li className="break-words">
        In YouTube Studio, upload {kit.file}, add {kit.subtitles} as subtitles and use “{kit.thumbnail}” as the thumbnail.
      </li>
      {kit.fields.map(([label, value]) => (
        <li key={label} className="space-y-1">
          <p className="break-words">{label}: {value}</p>
          <Button size="sm" variant="outline" onClick={() => copy(value, label)}>Copy {label.toLowerCase()}</Button>
        </li>
      ))}
      <li>Press “Scheduled in YouTube” once it is set up, and once it is live, post the comment, pin it and press “Comment pinned”.</li>
    </ol>
  )
}

/** The made video's YouTube link: saved here, it shows on the site's Videos page. */
function LinkField({ link, onSave }) {
  const [value, setValue] = useState(link || '')
  return (
    <div className="flex gap-2">
      <input
        aria-label="YouTube link"
        placeholder="YouTube link, once it is live"
        className="min-w-0 flex-1 border border-line bg-transparent px-2 py-1 text-sm text-paper"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
      {value.trim() !== (link || '') ? (
        <Button size="sm" variant="outline" onClick={() => onSave(value.trim())}>
          Save link
        </Button>
      ) : null}
    </div>
  )
}

/** One YT idea. "Copy chat" also ticks it on the Ideas page and plans it on the picked day (default: the first one not in `taken`). */
export default function YtChatCard({ idea, taken = [] }) {
  const router = useRouter()
  const [open, setOpen] = useState(Boolean(idea.day)) // a planned chat shows its steps
  const kit = uploadKit(idea.text)
  const [day, setDay] = useState('')
  // An hour ahead, so after 11 pm the first day offered is tomorrow.
  const today = adminDay(Date.now() + 3_600_000)
  const picked = day || idea.day || nextFreeDay(taken, today)

  async function save(patch) {
    try {
      const res = await fetch('/api/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: idea.id, ...patch }),
      })
      if (!res.ok) throw new Error()
      router.refresh()
    } catch {
      toast('Save failed')
    }
  }

  function onCopy() {
    copy(kit.command, 'Chat')
    setOpen(true)
    if (!idea.done || picked !== idea.day) save({ day: picked, done: true })
  }

  return (
    <div className="space-y-2 border border-line p-3">
      <p className="whitespace-pre-line break-words text-sm text-muted-foreground">{idea.text}</p>
      {idea.day ? (
        <p className="text-sm text-paper">
          {idea.pinned ? 'Posted' : idea.scheduled ? 'Scheduled' : 'Planned'}: {dayLabel(idea.day)}, {ytTrends.time}
        </p>
      ) : null}
      {idea.day ? <LinkField link={idea.link} onSave={(link) => save({ link })} /> : null}
      {idea.day ? <SharedOn results={idea.pinned ? [{ id: 'youtube', ok: true }] : []} networks={['youtube']} /> : null}
      <div className="flex flex-wrap gap-2">
        {kit ? (
          <input type="date" aria-label="Post day" className="border border-line bg-transparent px-2 text-sm text-paper" value={picked} min={today} onChange={(e) => setDay(e.target.value)} />
        ) : null}
        <Button size="sm" variant="outline" onClick={onCopy}>Copy chat</Button>
        {idea.day && !idea.pinned ? (
          <>
            {idea.scheduled ? null : <Button size="sm" variant="outline" onClick={() => save({ scheduled: true })}>Scheduled in YouTube</Button>}
            <Button size="sm" onClick={() => save({ pinned: true })}>Comment pinned</Button>
            <Button size="sm" variant="ghost" onClick={() => save(UNPLAN)}>Remove</Button>
          </>
        ) : null}
      </div>
      {open ? <NextSteps kit={kit} /> : null}
    </div>
  )
}
