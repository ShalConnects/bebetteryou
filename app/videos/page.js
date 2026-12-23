import Link from 'next/link'
import FilterMenu from '@/components/site/FilterMenu'
import VideoTile from '@/components/site/VideoTile'
import { Page, PageIntro, Pager } from '@/components/site/ui'
import { getUrl } from '@/config/app'
import { resolveSort } from '@/libs/content'
import { quoteSorts } from '@/libs/quotes-url'
import { buildMetadata } from '@/libs/seo'
import { listVideos, videoKinds, videoPageSize, videosHref, videosTitle } from '@/libs/videos'

const intro = 'Every story and Short, newest first. Each one opens on YouTube.'
const sorts = quoteSorts.filter((s) => s.id !== 'random')

/** `?type=shorts|videos`, `?sort=oldest`, `?page=n`: the same trio of controls as /quotes. */
const options = (sp) => ({
  type: sp?.type === 'shorts' ? 'short' : 'video',
  sort: resolveSort(sp?.sort) === 'oldest' ? 'oldest' : 'newest',
  page: Math.max(Number(sp?.page) || 1, 1),
})

export async function generateMetadata({ searchParams }) {
  const { type, sort, page } = options(await searchParams)
  return buildMetadata({
    title: videosTitle({ type, page, sort }),
    description: intro,
    // Sort orders are the same videos, so they share the unsorted page's canonical.
    url: getUrl(videosHref({ type, page })),
  })
}

/** All videos or all Shorts, filtered, sorted and paged like /quotes. Nothing plays here: every tile opens YouTube. */
export default async function VideosPage({ searchParams }) {
  const { type, sort, page: asked } = options(await searchParams)
  const found = await listVideos(type)
  const all = sort === 'oldest' ? [...found].reverse() : found
  const pages = Math.max(1, Math.ceil(all.length / videoPageSize))
  const page = Math.min(asked, pages)
  const rows = all.slice((page - 1) * videoPageSize, page * videoPageSize)
  const menu = (label, active, items, href) => (
    <FilterMenu label={label} active={active} options={items.map((o) => ({ ...o, href: href(o.id) }))} />
  )
  return (
    <Page>
      <PageIntro
        srTitle="Videos"
        aside={
          <div className="flex flex-wrap items-center justify-center gap-3">
            {menu('Type', type, videoKinds, (id) => videosHref({ type: id, sort }))}
            {menu('Sort', sort, sorts, (id) => videosHref({ type, sort: id }))}
          </div>
        }
      >
        {intro}
      </PageIntro>
      {rows.length ? (
        <ul
          className={`grid gap-5 ${type === 'short' ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5' : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3'}`}
        >
          {rows.map((v, i) => (
            <li key={v.href}>
              <VideoTile v={v} i={i} />
              {v.story ? (
                <Link href={v.story} className="tag mt-2 inline-flex">
                  Read the story
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-quiet">Nothing here yet.</p>
      )}
      <Pager
        page={page}
        pages={pages}
        href={(p) => videosHref({ type, page: p, sort })}
        total={all.length}
        pageSize={videoPageSize}
      />
    </Page>
  )
}
