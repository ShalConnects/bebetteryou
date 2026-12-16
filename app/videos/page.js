import Link from 'next/link'
import SocialIcon from '@/components/site/SocialIcon'
import { tiltAt } from '@/components/site/TableCard'
import { Page, PageIntro, Pager } from '@/components/site/ui'
import { getUrl } from '@/config/app'
import { buildMetadata } from '@/libs/seo'
import { listVideos, videoPageSize } from '@/libs/videos'

export const metadata = buildMetadata({
  title: 'Videos',
  description: 'Every BeBetterYou story and Short, newest first. Each one opens on YouTube.',
  url: getUrl('/videos'),
})

const filters = [
  ['video', 'Videos'],
  ['short', 'Shorts'],
]

/** A thumbnail that opens the video on YouTube (a new tab); the tile shape follows the video's. */
const VideoTile = ({ v, i }) => (
  <a href={v.href} target="_blank" rel="noreferrer" className="block">
    <span className="tilt-cover relative block" style={{ '--tilt': tiltAt(i) }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={v.thumb}
        alt={v.title}
        loading="lazy"
        className={`w-full object-cover ${v.kind === 'short' ? 'aspect-[9/16]' : 'aspect-video'}`}
      />
      <span className="absolute right-2 top-2 rounded-full bg-ink/70 p-1.5 text-paper" aria-hidden>
        <SocialIcon id="youtube" className="size-4" />
      </span>
    </span>
    <span className="mt-3 block text-sm text-paper">{v.title}</span>
    <span className="block font-display text-xs text-quiet">
      {new Date(v.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}
    </span>
  </a>
)

/** All videos or all Shorts, two filters, paged. Nothing plays here: every tile opens YouTube. */
export default async function VideosPage({ searchParams }) {
  const q = await searchParams
  const kind = q?.type === 'shorts' ? 'short' : 'video'
  const all = await listVideos(kind)
  const pages = Math.max(1, Math.ceil(all.length / videoPageSize))
  const page = Math.min(Math.max(Number(q?.page) || 1, 1), pages)
  const rows = all.slice((page - 1) * videoPageSize, page * videoPageSize)
  const href = (p, type = kind === 'short' ? 'shorts' : 'videos') => `/videos?type=${type}${p > 1 ? `&page=${p}` : ''}`
  return (
    <Page>
      <PageIntro title="Videos">Every story and Short, newest first. Each one opens on YouTube.</PageIntro>
      <nav className="mb-10 flex gap-3" aria-label="Filter">
        {filters.map(([id, label]) => (
          <Link
            key={id}
            href={href(1, id === 'short' ? 'shorts' : 'videos')}
            className={`chip ${id === kind ? 'chip-on' : ''}`}
            aria-current={id === kind ? 'page' : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      {rows.length ? (
        <ul
          className={`grid gap-5 ${kind === 'short' ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5' : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3'}`}
        >
          {rows.map((v, i) => (
            <li key={v.href}>
              <VideoTile v={v} i={i} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-quiet">Nothing here yet.</p>
      )}
      <Pager page={page} pages={pages} href={href} total={all.length} pageSize={videoPageSize} />
    </Page>
  )
}
