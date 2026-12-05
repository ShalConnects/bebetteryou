import Link from 'next/link'
import RayVideo, { rayDay } from '@/components/site/RayVideo'
import SectionHead from '@/components/site/SectionHead'
import { tiltAt } from '@/components/site/TableCard'

/** Home: the newest Ray video and a way to the rest. */
export default function RayStrip({ ray }) {
  if (!ray) return null
  return (
    <section className="border-t border-line">
      <div className="section">
        <div className="shell-inner mx-auto grid max-w-3xl items-center gap-8 sm:grid-cols-[minmax(0,16rem)_1fr]">
          <RayVideo ray={ray} quote={ray.quote} href={`/ray/${ray.slug}`} />
          <div className="space-y-3 text-center sm:text-left">
            <h2 className="heading-sm">Latest from Ray</h2>
            <p className="lede">Ray talks through one of our cards in a few seconds, three times a week.</p>
            <Link href="/ray" className="btn">
              Watch all of Ray
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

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
          <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] items-start gap-5 md:grid-cols-[16rem_minmax(0,1fr)_9rem] md:gap-10">
            <RayVideo ray={first} featured bare />
            <ul className="grid gap-6 md:col-start-3 md:row-start-1">
              {rest.map((r, i) => (
                <li key={r.slug}>{rayTile(r, i + 1, `/ray/${r.slug}`)}</li>
              ))}
            </ul>
            <div className="col-span-2 space-y-4 md:col-span-1 md:col-start-2 md:row-start-1 md:self-center">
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
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
