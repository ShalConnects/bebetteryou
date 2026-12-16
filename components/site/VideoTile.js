import SocialIcon from '@/components/site/SocialIcon'
import { tiltAt } from '@/components/site/TableCard'

/** A video thumbnail that opens it on YouTube (a new tab); its shape follows the video's (16:9 or 9:16). */
export default function VideoTile({ v, i }) {
  return (
    <a href={v.href} target="_blank" rel="noreferrer" className="block">
      <span className="tilt-cover relative block" style={{ '--tilt': tiltAt(i) }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={v.thumb}
          alt={v.title}
          loading="lazy"
          className={`w-full object-cover ${v.kind === 'short' ? 'aspect-[9/16]' : 'aspect-video'}`}
        />
        <span className="absolute right-2 top-2 rounded-full bg-ink/70 p-1.5 text-paper" aria-hidden>
          <SocialIcon id="youtube" className="size-4" />
        </span>
      </span>
      <span className="mt-3 block text-sm text-paper">{v.title}</span>
      <span className="block font-display text-xs text-quiet">
        {new Date(v.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}
      </span>
    </a>
  )
}
