import CatalogFilters from '@/components/site/CatalogFilters'
import { PageIntro, QuoteGrid } from '@/components/site/ui'
import { getUrl } from '@/config/app'
import { founder } from '@/config/site'
import { listThoughts, param, resolveSeed, resolveSort } from '@/libs/content'
import { catalogHref, resolveView, sortQuotes } from '@/libs/quotes-url'
import { buildMetadata } from '@/libs/seo'

export const metadata = buildMetadata({ title: founder.thoughtsTitle, description: founder.thoughtsIntro, url: getUrl('/thoughts') })

const thoughtsHref = (opts) => catalogHref('/thoughts', opts)

/** Shal's Thoughts: cards the founder wrote himself (author = founder.name), laid out like /quotes. */
export default async function ThoughtsPage({ searchParams }) {
  const sp = await searchParams
  const sort = resolveSort(sp?.sort)
  const seed = resolveSeed(sort, sp?.seed)
  const view = resolveView(param(sp?.view))
  const cards = sortQuotes(await listThoughts(), sort, seed)
  return (
    <>
      <PageIntro
        srTitle={founder.thoughtsTitle}
        aside={<CatalogFilters hrefFor={thoughtsHref} sort={sort} seed={seed} view={view} />}
      >
        {founder.thoughtsLine}
      </PageIntro>
      {cards.length ? (
        <QuoteGrid items={cards} priorityCount={4} view={view} />
      ) : (
        <p className="text-center text-quiet">The first one is on its way.</p>
      )}
    </>
  )
}
