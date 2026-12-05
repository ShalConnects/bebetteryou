'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { postToday } from './today-api'

export default function RefreshNews() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const refresh = () => {
    setBusy(true)
    postToday({ action: 'news' }).then(() => router.refresh()).finally(() => setBusy(false))
  }
  return (
    <Button variant="outline" size="sm" disabled={busy} onClick={refresh}>
      {busy ? 'Refreshing…' : '↻ Refresh'}
    </Button>
  )
}
