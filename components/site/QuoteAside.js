'use client'

import Link from 'next/link'
import QuoteShareRail, { useShareProps } from '@/components/site/QuoteShare'
import { RelatedBooks, RelatedPosts } from '@/components/site/RelatedContent'
import SignupTile from '@/components/site/SignupTile'
import TraditionPassage from '@/components/site/TraditionPassage'
import { themeHref, themeLabel } from '@/config/themes'

export default function QuoteAside({ quote, prev, next, share, books = [], posts = [], lane }) {
  const theme = quote.theme
  const shareProps = useShareProps(share, quote)

  return (
    <aside className="quote-aside" aria-label="Quote details">
      <QuoteShareRail {...shareProps} layout="row" showActions={false} />
      {quote.meaning ? (
        <section>
          <h2 className="text-[11px] uppercase tracking-[0.2em] text-quiet">What it means</h2>
          <p className="mt-3 leading-relaxed text-body/85">{quote.meaning}</p>
        </section>
      ) : null}
      <TraditionPassage tags={quote.tags} slug={quote.slug} n={quote.n} theme={theme} />
      <RelatedPosts posts={posts} />
      <RelatedBooks books={books} />
      {lane ? (
        <Link href={themeHref(lane)} className="nav-link block text-accent">
          More quotes about {themeLabel(lane).toLowerCase()} →
        </Link>
      ) : null}
      <SignupTile />
      <nav className="flex justify-between border-t border-line pt-5 text-[11px] uppercase tracking-[0.2em] text-quiet">
        {prev ? (
          <Link href={`/quotes/${prev.slug}`} className="inline-flex min-h-10 items-center hover:text-paper">
            ← #{prev.n}
          </Link>
        ) : (
          <span />
        )}
        <Link href="/quotes" className="inline-flex min-h-10 items-center hover:text-paper">
          All
        </Link>
        {next ? (
          <Link href={`/quotes/${next.slug}`} className="inline-flex min-h-10 items-center hover:text-paper">
            #{next.n} →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </aside>
  )
}
