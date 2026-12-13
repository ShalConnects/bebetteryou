'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import YtChatCard from '@/components/dashboard/YtChatCard'
import { toast } from '@/components/dashboard/toast'
import { plural } from '@/libs/dashboard-ops'

/** The open YT ideas, one card each, and "Find now". */
export default function YtChats({ ideas, taken }) {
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
      {ideas.map((idea) => <YtChatCard key={idea.id} idea={idea} taken={taken} />)}
    </div>
  )
}
