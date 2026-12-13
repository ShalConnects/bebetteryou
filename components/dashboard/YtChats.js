'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { copy } from '@/components/dashboard/FableBoard'
import { toast } from '@/components/dashboard/toast'
import { plural } from '@/libs/dashboard-ops'
import { hasChat } from '@/libs/yt-trends/plan'

/** The open YT ideas with a copy button each, and "Find now". */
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
      {ideas.map((idea) => (
        <div key={idea.id} className="space-y-2 border border-line p-3">
          <p className="whitespace-pre-line break-words text-sm text-muted-foreground">{idea.text}</p>
          <Button size="sm" variant="outline" onClick={() => copy(idea.text, hasChat(idea.text) ? 'Chat' : 'Topic')}>
            {hasChat(idea.text) ? 'Copy chat' : 'Copy topic'}
          </Button>
        </div>
      ))}
    </div>
  )
}
