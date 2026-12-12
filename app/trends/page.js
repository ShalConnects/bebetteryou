import Link from 'next/link'
import FilterMenu from '@/components/site/FilterMenu'
import { Page, PageIntro } from '@/components/site/ui'
import { getUrl } from '@/config/app'
import { resolveSort } from '@/libs/content'
import { quoteSorts } from '@/libs/quotes-url'
import { buildMetadata } from '@/libs/seo'
import { readTrends } from '@/libs/trends/store'
import { sourceName, trendDay, trendPath } from '@/libs/trends/url'

export const revalidate = 3600
export const metadata = buildMetadata({
  title: 'Trends',
  description: 'A daily card inspired by what the US is talking about, newest first.',
  url: getUrl('/trends'),
})

/** Newest or oldest first, with the same Sort menu as /quotes. */
const sorts = quoteSorts.filter((s) => s.id !== 'random')

/** Posted trend cards, each under its date and the trend that inspired it. */
export default async function TrendsPage({ searchParams }) {
  const sort = resolveSort((await searchParams)?.sort) === 'oldest' ? 'oldest' : 'newest'
  const posted = await readTrends({ status: 'posted' })
  const rows = sort === 'oldest' ? [...posted].reverse() : posted
  return (
    <Page>
      <PageIntro
        srTitle="Trends"
        aside={<FilterMenu label="Sort" active={sort} options={sorts.map((s) => ({ ...s, href: s.id === 'newest' ? '/trends' : `/trends?sort=${s.id}` }))} />}
      >
        What people were talking about that day, and a card to carry from it.
      </PageIntro>
      {rows.length ? (
        <ol className="grid grid-cols-1 gap-10 min-[400px]:grid-cols-2 md:grid-cols-3">
          {rows.map((row) => (
            <li key={row.date} id={row.date} className="scroll-mt-24 space-y-3">
              {/* One line, so every card starts at the same height; the full text shows on hover. */}
              <p className="truncate font-display text-sm text-quiet" title={`${trendDay(row.date)} · ${row.topic}`}>
                {trendDay(row.date)} · trending on {sourceName[row.source] || row.source}: <span className="text-body">{row.topic}</span>
              </p>
              <Link href={trendPath(row)} className="block overflow-hidden rounded-[10px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={row.src} alt={row.text} className="w-full" loading="lazy" />
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-center text-quiet">The first trend card is coming soon.</p>
      )}
    </Page>
  )
}
