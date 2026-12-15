'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Sheet } from '@/components/ui/sheet'
import { cn } from '@/libs/cn'

/** A row or button that opens `children` (any editor) in the side panel; closing after an edit or button press refreshes the page's data. */
export default function OpenInPanel({ title, summary, className, defaultOpen = false, wide = false, children }) {
  const [open, setOpen] = useState(defaultOpen)
  const router = useRouter()
  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={cn('w-full text-left', className)}>
        {summary}
      </button>
      {open ? (
        <Sheet title={title} wide={wide} onClose={(touched) => (setOpen(false), touched && router.refresh())}>
          {children}
        </Sheet>
      ) : null}
    </>
  )
}
