'use client'

import { X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from '@/components/dashboard/toast'

/** ✕ beside a row: POSTs `body` to `endpoint` (which hides it), then refreshes. */
export default function IgnoreButton({ endpoint, body }) {
  const router = useRouter()

  async function ignore() {
    const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    toast(res.ok ? 'Ignored' : 'Save failed')
    if (res.ok) router.refresh()
  }

  return (
    <button type="button" onClick={ignore} aria-label="Ignore this" title="Ignore this" className="shrink-0 p-1 text-muted-foreground hover:text-foreground">
      <X className="size-4" aria-hidden />
    </button>
  )
}
