'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { toast } from '@/components/dashboard/toast'

/** Cancel one scheduled social post (by its schedule id), then refresh the calendar. */
export default function CancelSchedule({ id }) {
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  async function cancel() {
    if (!window.confirm('Cancel this scheduled post?')) return
    setBusy(true)
    try {
      const res = await fetch(`/api/social/post?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to cancel')
      toast('Schedule canceled')
      router.refresh()
    } catch (err) {
      toast(err.message)
      setBusy(false)
    }
  }

  return (
    <Button type="button" variant="outline" size="sm" disabled={busy} onClick={cancel}>
      {busy ? 'Canceling…' : 'Cancel scheduled post'}
    </Button>
  )
}
