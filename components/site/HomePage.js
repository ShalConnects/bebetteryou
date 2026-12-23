import Image from 'next/image'
import Link from 'next/link'
import Hero from '@/components/Hero'
import DeckStrip from '@/components/site/DeckStrip'
import { RayFeature, rayTile } from '@/components/site/RayStrip'
import NewsletterForm from '@/components/site/NewsletterForm'
import ReadDeeper from '@/components/site/ReadDeeper'
import VideoTile from '@/components/site/VideoTile'
import WearIt from '@/components/site/WearIt'
import JsonLd from '@/components/site/JsonLd'
import { appConfig } from '@/config/app'
import { practiceCopy, practiceDiscoverable } from '@/config/practice'
import { predictTeaser } from '@/config/predict'
import { copy, heroVideo, shop } from '@/config/site'
import { homeQuoteCount } from '@/libs/content'
import { readingMinutes } from '@/libs/blog'
import { isLive } from '@/libs/fables/plan'
import { homeData, readersLabel } from '@/libs/home-data'
import { siteJsonLd } from '@/libs/seo'
import { trendDay, trendPath } from '@/libs/trends/url'
import { tiltAt } from '@/components/site/TableCard'

/** Trend card tile with its date and topic. */
const trendTile = (t, i, href) => (
  <Link href={href} className="block">
    <span className="tilt-cover block" style={{ '--tilt': tiltAt(i) }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={t.src} alt={t.text} loading="lazy" className="h-auto w-full" />
    </span>
    <span className="mt-3 block font-display text-sm text-quiet">
      {i === 0 ? <span className="mr-2 rounded-full bg-accent px-2 py-0.5 text-[10px] uppercase tracking-[0.15em] text-accent-ink">Latest</span> : null}
      {trendDay(t.date)} · {t.topic}
    </span>
  </Link>
)

/** The home page: one heading row style for every section, ordered by how often they change. */
export default async function HomePage() {
  const { pool, newest, moods, rays, trends, videos, posts, book, printLive, printable, readers } = await homeData()
  const s = {
    deck: <DeckStrip key="deck" items={newest.slice(0, homeQuoteCount)} />,
    trending: trends.length ? (
      <DeckStrip key="trending" title="Trending" allHref="/trends" allLabel="All trends" items={trends.slice(0, 5)} hrefFor={trendPath} render={trendTile} />
    ) : null,
    ray:
      rays.length >= 5 ? (
        <DeckStrip key="ray" title="Ray" allHref="/ray" allLabel="All of Ray" items={rays.slice(0, 5)} hrefFor={(r) => `/ray/${r.slug}`} render={rayTile} />
      ) : rays.length ? (
        <RayFeature key="ray" rays={rays.slice(0, 4)} />
      ) : null,
    videos: videos.length ? (
      <DeckStrip key="videos" title="Videos" allHref="/videos" allLabel="All videos" items={videos.slice(0, 5)} render={(v, i) => <VideoTile v={v} i={i} />} />
    ) : null,
    shop: printLive && printable ? <WearIt key="shop" quote={printable} /> : null,
    read: <ReadDeeper key="read" posts={posts} minutes={posts.map(readingMinutes)} book={book} />,
  }
  const order = ['deck', 'trending', 'ray', 'videos', 'read', 'shop']

  return (
    <>
      <JsonLd data={siteJsonLd()} />
      <Hero quotes={pool} moods={moods} video={heroVideo} />
      {isLive(predictTeaser.until) ? null : (
        <p className="inset-x-page border-t border-line py-4 text-center text-body">
          {predictTeaser.text}{' '}
          <Link href="/predict" className="whitespace-nowrap text-accent underline-offset-4 hover:underline">
            {predictTeaser.cta}
          </Link>
        </p>
      )}

      <div className="home-bands">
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
              <p className="lede mx-auto">
                {readersLabel(readers) ? `Join ${readersLabel(readers)} readers. ` : null}
                {copy.newsletterSub}
              </p>
              <NewsletterForm />
            </div>
          </div>
        </section>
      </div>
    </>
  )
}
