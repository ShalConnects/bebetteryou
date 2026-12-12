import Link from 'next/link'
import RayVideo, { rayDay } from '@/components/site/RayVideo'
import SectionHead from '@/components/site/SectionHead'
import { tiltAt } from '@/components/site/TableCard'

/** Tall poster tile for a Ray video, linking to its page. */
export const rayTile = (r, i, href) => (
  <Link href={href} className="block">
    <span className="tilt-cover relative block" style={{ '--tilt': tiltAt(i) }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={r.poster} alt={r.script} loading="lazy" className="aspect-[9/16] w-full object-cover" />
      <span className="absolute inset-0 grid place-items-center text-4xl text-paper/90" aria-hidden>
        ▶
      </span>
    </span>
    <span className="mt-3 block font-display text-sm text-quiet">{rayDay(r.postAt)}</span>
  </Link>
)

/** Home (few videos yet): the newest playing, the rest as small tiles beside it. */
export function RayFeature({ rays }) {
  const [first, ...rest] = rays
  return (
    <section className="border-t border-line">
      <div className="section">
        <div className="shell-inner">
          <SectionHead title="Ray" sub="One of our cards, talked through in a few seconds.">
            <Link href="/ray" className="nav-link text-accent">
              All of Ray →
            </Link>
          </SectionHead>
          <div className="grid items-start gap-8 md:grid-cols-[16rem_minmax(0,1fr)] md:gap-12">
            <div className="mx-auto w-full max-w-xs md:max-w-none">
              <RayVideo ray={first} featured bare />
            </div>
            <div className="space-y-5">
              <Link href={`/ray/${first.slug}`} className="font-display text-xs uppercase tracking-[0.15em] text-quiet hover:underline">
                {rayDay(first.postAt)}
              </Link>
              {first.script ? <p className="font-display text-2xl leading-snug text-paper md:text-3xl">“{first.script}”</p> : null}
              <p className="flex flex-wrap items-center gap-6">
                <Link href="/ray" className="btn">
                  Watch all of Ray
                </Link>
                {first.quote ? (
                  <Link href={`/quotes/${first.quote.slug}`} className="nav-link text-accent">
                    Card #{first.quote.n} →
                  </Link>
                ) : null}
              </p>
              {rest.length ? (
                <ul className="grid max-w-md grid-cols-3 gap-4 pt-4">
                  {rest.map((r, i) => (
                    <li key={r.slug}>{rayTile(r, i + 1, `/ray/${r.slug}`)}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
