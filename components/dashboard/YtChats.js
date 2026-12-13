'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { copy } from '@/components/dashboard/FableBoard'
import { toast } from '@/components/dashboard/toast'
import { plural } from '@/libs/dashboard-ops'
import { hasChat, uploadKit } from '@/libs/yt-trends/plan'

/** What to do after "Copy chat": make the video, upload it, paste the texts. */
function NextSteps({ kit }) {
  return (
    <ol className="list-decimal space-y-2 pl-5 text-sm text-muted-foreground">
      <li>Paste in Terminal on your Mac and press Enter.</li>
      <li className="break-words">
        In YouTube Studio, upload {kit.file} and add {kit.subtitles} as subtitles.
      </li>
      {kit.fields.map(([label, value]) => (
        <li key={label} className="space-y-1">
          <p className="break-words">{label}: {value}</p>
          <Button size="sm" variant="outline" onClick={() => copy(value, label)}>Copy {label.toLowerCase()}</Button>
        </li>
      ))}
      <li>Once it is live, post the comment and pin it.</li>
    </ol>
  )
}

function IdeaCard({ text }) {
  const [open, setOpen] = useState(false)
  const kit = hasChat(text) ? uploadKit(text) : null

  function onCopy() {
    copy(kit?.command || text, kit ? 'Chat' : 'Topic')
    setOpen(Boolean(kit))
  }

  return (
    <div className="space-y-2 border border-line p-3">
      <p className="whitespace-pre-line break-words text-sm text-muted-foreground">{text}</p>
      <Button size="sm" variant="outline" onClick={onCopy}>{kit ? 'Copy chat' : 'Copy topic'}</Button>
      {open && <NextSteps kit={kit} />}
    </div>
  )
}

/** The open YT ideas, one card each, and "Find now". */
export default function YtChats({ ideas }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function find() {
    setBusy(true)
    try {
      const res = await fetch('/api/yt-trends', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Find failed')
      toast(`Added ${plural(data.added, 'idea')}`)
      router.refresh()
    } catch (err) {
      toast(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <Button size="sm" variant="outline" disabled={busy} onClick={find}>
        {busy ? 'Finding…' : 'Find now'}
      </Button>
      {ideas.map((idea) => <IdeaCard key={idea.id} text={idea.text} />)}
    </div>
  )
}
