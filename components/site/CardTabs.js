'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { cardTabs } from '@/config/site'

/** All cards | Trending | Shal’s Thoughts. The line under the open tab slides to the next one. */
export default function CardTabs() {
  const path = usePathname()
  const nav = useRef(null)
  const [line, setLine] = useState(null)

  // Measured, so it also follows screen turns and late fonts.
  useEffect(() => {
    const tab = nav.current.querySelector('[aria-current]')
    if (!tab) return
    const watch = new ResizeObserver(() => setLine({ left: tab.offsetLeft, width: tab.offsetWidth }))
    watch.observe(nav.current)
    watch.observe(tab)
    return () => watch.disconnect()
  }, [path])

  return (
    <nav
      ref={nav}
      className="relative mb-4 flex justify-center gap-3 whitespace-nowrap border-b border-line sm:gap-8"
      aria-label="Cards"
    >
      {cardTabs.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          prefetch
          aria-current={href === path ? 'page' : undefined}
          className={`${href === path ? 'tag-active' : 'tag'} tracking-[0.1em] sm:tracking-[0.2em]`}
        >
          {label}
        </Link>
      ))}
      {line ? (
        <span
          className="absolute -bottom-px h-px bg-accent transition-[left,width] duration-300 ease-out motion-reduce:transition-none"
          style={line}
          aria-hidden
        />
      ) : null}
    </nav>
  )
}
