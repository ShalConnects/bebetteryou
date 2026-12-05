import Link from 'next/link'
import { postNetworks } from '@/config/social'

const labels = Object.fromEntries(postNetworks.map((n) => [n.id, n.label]))
export const rayDay = (at) => new Date(at).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

/**
 * One Ray video. `featured` plays muted on a loop; `href` links the date to the video's own page;
 * the script is shown as text (sound-off viewers, search engines).
 */
export default function RayVideo({ ray, quote, featured = false, href, compact = false, bare = false }) {
  const elsewhere = (ray.results || []).filter((r) => r.ok && r.url)
  return (
    <figure className={compact ? 'mx-auto max-w-xs space-y-2' : 'space-y-3'}>
      <video
        src={ray.videoUrl}
        poster={ray.poster}
        controls
        playsInline
        {...(featured ? { autoPlay: true, muted: true, loop: true, preload: 'auto' } : { preload: 'none' })}
        className="aspect-[9/16] w-full bg-black"
      />
      {bare ? null : (
        <figcaption className="space-y-1 text-sm text-quiet">
          <p className="font-display text-xs uppercase tracking-[0.15em]">
            {href ? (
              <Link href={href} className="hover:underline">
                {rayDay(ray.postAt)}
              </Link>
            ) : (
              rayDay(ray.postAt)
            )}
          </p>
          {ray.script ? <p className="text-body/90">“{ray.script}”</p> : null}
          {quote ? (
            <Link href={`/quotes/${quote.slug}`} className="block hover:underline">
              Card #{quote.n} →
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
      )}
    </figure>
  )
}
