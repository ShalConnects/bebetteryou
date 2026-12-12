import { getQuote, listQuotes, neighbors } from '@/libs/content'
import { quoteAlt, quoteLabel, quoteOneLine, quoteTitle } from '@/libs/quote-text'
import { relatedForQuote } from '@/libs/related'
import { themesForQuote } from '@/libs/scripture'
import { themesMap } from '@/libs/tag-lane'
import { readTags } from '@/libs/tags-store'
import { buildMetadata, quoteJsonLd } from '@/libs/seo'
import JsonLd from '@/components/site/JsonLd'
import { appConfig, getUrl } from '@/config/app'
import QuoteAside from '@/components/site/QuoteAside'
import QuoteDetailMedia from '@/components/site/QuoteDetailMedia'
import RayVideo from '@/components/site/RayVideo'
import { postedRays } from '@/libs/ray/store'
import { Page } from '@/components/site/ui'
import { notFound, redirect } from 'next/navigation'
import { cardNumber } from '@/libs/thought'

export async function generateStaticParams() {
  return (await listQuotes()).map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const quote = await getQuote(slug)
  if (!quote) return buildMetadata({ title: 'Quote' })
  return buildMetadata({
    title: quoteTitle(quote),
    description: quoteOneLine(quote.text) || `Quote card ${cardNumber(quote)}`,
    image: quote.src,
    url: getUrl(`/quotes/${quote.slug}`),
  })
}

export default async function QuotePage({ params }) {
  const { slug } = await params
  /** Trend cards have their own pages under /trends. */
  if (slug.startsWith('trend-')) redirect(`/trends/${slug.slice(6)}`)
  const quote = await getQuote(slug)
  if (!quote) notFound()
  const { prev, next } = await neighbors(quote.slug)
  const share = {
    url: getUrl(`/quotes/${quote.slug}`),
    text: quoteLabel(quote),
    image: getUrl(quote.src),
    fileName: `bby${quote.n}.jpg`,
  }
  const related = await relatedForQuote(quote)
  const [lane] = themesForQuote(quote.tags, quote.theme, themesMap(await readTags()))
  const rayVideo = (await postedRays()).find((r) => r.slug === quote.slug)
  const books = appConfig.features.enableBooks ? related.books : []
  const posts = appConfig.features.enableBlog ? related.posts : []

  return (
    <Page as="article">
      <h1 className="sr-only">{quoteTitle(quote)}</h1>
      <div className="quote-detail-grid">
        <QuoteDetailMedia quote={quote} share={share} alt={quoteAlt(quote)} priority />
        <QuoteAside quote={quote} prev={prev} next={next} share={share} books={books} posts={posts} lane={lane} />
      </div>
      {rayVideo ? (
        <section className="mt-12 space-y-3 text-center">
          <h2 className="font-display text-lg text-body">▶ Watch Ray talk about this card</h2>
          <RayVideo ray={rayVideo} href={`/ray/${rayVideo.slug}`} compact />
        </section>
      ) : null}
      <JsonLd data={quoteJsonLd(quote, share.url)} />
    </Page>
  )
}
