import Link from 'next/link'
import RayVideo from '@/components/site/RayVideo'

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
