'use client'

import { useEffect, useState } from 'react'

const STORE_KEY = 'bby:challenge'

/** One small task a day with a tick box. Ticks stay in this browser only; the list prints as a one-page tracker. */
export default function ChallengeTracker({ id, days }) {
  const key = `${STORE_KEY}:${id}`
  const [done, setDone] = useState([])

  useEffect(() => {
    try {
      setDone(JSON.parse(localStorage.getItem(key)) || [])
    } catch {
      /* no storage: ticks last until the page closes */
    }
  }, [key])

  function toggle(day) {
    const next = done.includes(day) ? done.filter((d) => d !== day) : [...done, day]
    setDone(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="print-sheet mt-6">
      <p className="hidden text-xl print:block">30 Days Better · bebetteryou.online/challenge</p>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-paper print:hidden" aria-live="polite">
          {done.length} of {days.length} days done
        </p>
        <button type="button" onClick={() => window.print()} className="btn print:hidden">
          Print the tracker
        </button>
      </div>
      <ol className="mt-6 divide-y divide-line print:columns-2 print:gap-8 print:divide-y-0">
        {days.map(({ title, text }, i) => {
          const day = i + 1
          const ticked = done.includes(day)
          return (
            <li key={day} className="print:break-inside-avoid">
              <label className="flex cursor-pointer gap-4 py-4 print:py-1">
                <input
                  type="checkbox"
                  checked={ticked}
                  onChange={() => toggle(day)}
                  className="mt-1 size-5 shrink-0 accent-accent"
                />
                <span className={ticked ? 'opacity-55' : undefined}>
                  <span className="block text-paper print:text-sm">
                    Day {day}: {title}
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-body/75 print:mt-0 print:text-xs">{text}</span>
                </span>
              </label>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
