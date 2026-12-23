'use client'

import { useState } from 'react'
import Image from 'next/image'
import SocialIcon from '@/components/site/SocialIcon'

/** A 16:9 YouTube video: only the poster loads until it's clicked, so the page stays fast. */
export default function VideoEmbed({ id, title, poster }) {
  const [playing, setPlaying] = useState(false)
  const frame = 'relative mt-8 block aspect-video w-full overflow-hidden bg-ink'
  if (playing) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
        title={title}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        className={frame}
      />
    )
  }
  return (
    <button type="button" onClick={() => setPlaying(true)} aria-label={`Play video: ${title}`} className={frame}>
      <Image src={poster} alt="" fill priority sizes="(max-width: 768px) 100vw, 42rem" className="object-cover" />
      <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
        <span className="rounded-full bg-ink/80 p-5 text-paper">
          <SocialIcon id="youtube" className="size-8" />
        </span>
      </span>
    </button>
  )
}
