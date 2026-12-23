import Link from 'next/link'
import FilterMenu from '@/components/site/FilterMenu'
import { PageIntro, tiltClass } from '@/components/site/ui'
import { getUrl } from '@/config/app'
import { param, resolveSort } from '@/libs/content'
import { catalogHref, quoteSorts, quoteViews, resolveView } from '@/libs/quotes-url'
import { buildMetadata } from '@/libs/seo'
import { readTrends } from '@/libs/trends/store'
import { sourceName, trendDay, trendPath } from '@/libs/trends/url'

export const revalidate = 3600
export const metadata = buildMetadata({
  title: 'Trends',
  description: 'A daily card inspired by what the US is talking about, newest first.',
  url: getUrl('/trends'),
})

/** The /quotes menus without what doesn't fit here: random order, and the classic grid with no captions. */
const sorts = quoteSorts.filter((s) => s.id !== 'random')
const views = quoteViews.filter((v) => v.id !== 'classic')

/** Posted trend cards, each above its date and the trend that inspired it. */
export default async function TrendsPage({ searchParams }) {
  const sp = await searchParams
  const sort = resolveSort(sp?.sort) === 'oldest' ? 'oldest' : 'newest'
  const view = resolveView(param(sp?.view))
  const posted = await readTrends({ status: 'posted' })
  const rows = sort === 'oldest' ? [...posted].reverse() : posted
  const menu = (label, active, options, pick) => (
    <FilterMenu label={label} active={active} options={options.map((o) => ({ ...o, href: catalogHref('/trends', { sort, view, ...pick(o.id) }) }))} />
  )
  return (
    <>
      <PageIntro
        srTitle="Trends"
        aside={
          <div className="flex flex-wrap items-center justify-center gap-5">
            {menu('Sort', sort, sorts, (id) => ({ sort: id }))}
            {menu('View', view, views, (id) => ({ view: id }))}
          </div>
        }
      >
        What people were talking about that day, and a card to carry from it.
      </PageIntro>
      {rows.length ? (
        <ol className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-8">
          {rows.map((row, i) => (
            <li key={row.date} id={row.date} className="scroll-mt-24">
              <Link href={trendPath(row)} className={`block ${tiltClass(view, i)}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={row.src} alt={row.text} className="w-full" loading="lazy" />
              </Link>
              {/* Two lines at most, so rows stay even; the full text shows on hover. */}
              <p className="mt-3 line-clamp-2 font-display text-sm text-quiet" title={`${trendDay(row.date)} · ${row.topic}`}>
                {trendDay(row.date)} · <span className="hidden sm:inline">trending on {sourceName[row.source] || row.source}: </span>
                <span className="text-body">{row.topic}</span>
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-center text-quiet">The first trend card is coming soon.</p>
      )}
    </>
  )
}
