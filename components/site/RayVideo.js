import Link from 'next/link'
import { postNetworks } from '@/config/social'

const labels = Object.fromEntries(postNetworks.map((n) => [n.id, n.label]))

/** One Ray video: player, and optionally its card link and where else it was posted. */
export default function RayVideo({ ray, quote, compact = false }) {
  const elsewhere = (ray.results || []).filter((r) => r.ok && r.url)
  return (
    <figure id={ray.slug} className={compact ? 'mx-auto max-w-xs space-y-2' : 'scroll-mt-24 space-y-3'}>
      <video src={ray.videoUrl} poster={ray.poster} controls playsInline preload="none" className="aspect-[9/16] w-full bg-black" />
      <figcaption className="space-y-1 text-sm text-quiet">
        {quote ? (
          <Link href={`/quotes/${quote.slug}`} className="block text-body hover:underline">
            #{quote.n} · {quote.text}
          </Link>
        ) : null}
        {elsewhere.length ? (
          <span className="flex flex-wrap gap-x-3">
            {elsewhere.map((r) => (
              <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">
                {labels[r.id] || r.id}
              </a>
            ))}
          </span>
        ) : null}
      </figcaption>
    </figure>
  )
}
