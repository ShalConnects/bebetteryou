import Image from 'next/image'
import Link from 'next/link'
import Hero from '@/components/Hero'
import DeckStrip from '@/components/site/DeckStrip'
import RayStrip from '@/components/site/RayStrip'
import NewsletterForm from '@/components/site/NewsletterForm'
import ReadDeeper from '@/components/site/ReadDeeper'
import WearIt from '@/components/site/WearIt'
import JsonLd from '@/components/site/JsonLd'
import { appConfig } from '@/config/app'
import { practiceCopy, practiceDiscoverable } from '@/config/practice'
import { copy, heroVideo, shop } from '@/config/site'
import { homeQuoteCount } from '@/libs/content'
import { readingMinutes } from '@/libs/blog'
import { homeData } from '@/libs/home-data'
import { siteJsonLd } from '@/libs/seo'
import { trendDay, trendPath } from '@/libs/trends/url'
import { rayDay } from '@/components/site/RayVideo'
import { tiltAt } from '@/components/site/TableCard'

/** Tall poster tile for a Ray video, linking to its page. */
const rayTile = (r, i, href) => (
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

/** Trend card tile with its date and topic. */
const trendTile = (t, i, href) => (
  <Link href={href} className="block">
    <span className="tilt-cover block" style={{ '--tilt': tiltAt(i) }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={t.src} alt={t.text} loading="lazy" className="h-auto w-full" />
    </span>
    <span className="mt-3 block font-display text-sm text-quiet">
      {trendDay(t.date)} · {t.topic}
    </span>
  </Link>
)

/**
 * The home page. `variant="preview"` is the redesign under review: one heading row style for every
 * section, Trending and Ray as strips, and sections ordered by how often they change.
 */
export default async function HomePage({ variant = 'live' }) {
  const { pool, newest, moods, rays, trends, posts, book, printLive, printable } = await homeData()
  const preview = variant === 'preview'
  const s = {
    deck: <DeckStrip key="deck" items={newest.slice(0, homeQuoteCount)} />,
    trending: trends.length ? (
      <DeckStrip key="trending" title="Trending" allHref="/trends" allLabel="All trends" items={trends.slice(0, 6)} hrefFor={trendPath} render={trendTile} />
    ) : null,
    ray: preview ? (
      <DeckStrip key="ray" title="Ray" allHref="/ray" allLabel="All of Ray" items={rays.slice(0, 6)} hrefFor={(r) => `/ray/${r.slug}`} render={rayTile} />
    ) : (
      <RayStrip key="ray" ray={rays[0]} />
    ),
    shop: printLive && printable ? <WearIt key="shop" quote={printable} head={preview} /> : null,
    read: <ReadDeeper key="read" posts={posts} minutes={posts.map(readingMinutes)} book={book} />,
  }
  const order = preview ? ['deck', 'trending', 'ray', 'read', 'shop'] : ['deck', 'ray', 'shop', 'read']

  return (
    <>
      <JsonLd data={siteJsonLd()} />
      <Hero quotes={pool} moods={moods} video={heroVideo} />

      {order.map((k) => s[k])}

      {!printLive && shop.url ? (
        <section className="border-t border-line">
          <div className="section">
            <div className="shell-inner mx-auto max-w-xl text-center">
              <div className="mb-8 flex justify-center" aria-hidden>
                <Image
                  src="/brand/mugtees.png"
                  alt=""
                  width={320}
                  height={320}
                  className="h-48 w-48 object-contain sm:h-56 sm:w-56 md:h-64 md:w-64"
                  priority={false}
                />
              </div>
              <h2 className="heading-sm">{copy.homePrintTitle}</h2>
              <p className="lede mx-auto">{copy.homePrintSub}</p>
              <p className="mt-8">
                <a href={shop.url} target="_blank" rel="noopener noreferrer" className="btn">
                  {copy.homePrintCta}
                </a>
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {appConfig.features.enablePractice && practiceDiscoverable ? (
        <section className="border-t border-line">
          <div className="section">
            <div className="shell-inner mx-auto max-w-xl text-center">
              <h2 className="heading-sm">{practiceCopy.homeCtaTitle}</h2>
              <p className="lede mx-auto">{practiceCopy.homeCtaSub}</p>
              <p className="mt-8">
                <Link href="/practice" className="btn">
                  {practiceCopy.homeCta}
                </Link>
              </p>
            </div>
          </div>
        </section>
      ) : null}

      <section className="border-t border-line">
        <div className="section">
          <div className="shell-inner mx-auto max-w-xl text-center">
            <h2 className="heading-sm">{copy.newsletterTitle}</h2>
            <p className="lede mx-auto">{copy.newsletterSub}</p>
            <NewsletterForm />
          </div>
        </div>
      </section>
    </>
  )
}
