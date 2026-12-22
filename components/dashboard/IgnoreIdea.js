'use client'

import { X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from '@/components/dashboard/toast'

/** ✕ beside a to-do row: the idea is hidden from every list (it stays in the database). */
export default function IgnoreIdea({ id }) {
  const router = useRouter()

  async function ignore() {
    const res = await fetch('/api/ideas', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, ignored: true }) })
    toast(res.ok ? 'Ignored' : 'Save failed')
    if (res.ok) router.refresh()
  }

  return (
    <button type="button" onClick={ignore} aria-label="Ignore this" title="Ignore this" className="shrink-0 p-1 text-muted-foreground hover:text-foreground">
      <X className="size-4" aria-hidden />
    </button>
  )
}
