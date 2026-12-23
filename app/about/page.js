import Link from 'next/link'
import CardGrid from '@/components/site/CardGrid'
import SectionHead from '@/components/site/SectionHead'
import StatRow from '@/components/site/StatRow'
import { Page, PageIntro } from '@/components/site/ui'
import { copy, founder, socials } from '@/config/site'
import { listBooks } from '@/libs/books'
import { listQuotes, listThoughts } from '@/libs/content'
import { readerCount, readersLabel } from '@/libs/home-data'
import { youtubeStats } from '@/libs/milestones'
import { buildMetadata } from '@/libs/seo'
import { cachedReadyNetworks } from '@/libs/social/status-cache'
import { postedRays } from '@/libs/ray/store'
import { readTrends } from '@/libs/trends/store'
import { listVideos } from '@/libs/videos'

export const revalidate = 3600

export const metadata = buildMetadata({ title: 'About', description: founder.about[0] })

/** About text with the company name as a link. */
const linkCompany = (text, { name, href }) =>
  text.split(name).flatMap((part, i) => [
    i ? (
      <a key={i} href={href} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-paper">
        {name}
      </a>
    ) : null,
    part,
  ])

/** About: who's behind it, why, what we make, live numbers, and the latest of Shal's Thoughts. */
export default async function AboutPage() {
  const [cards, readers, latest, networks, youtube, videos, rays, trends] = await Promise.all([
    listQuotes(),
    readerCount(),
    listThoughts(),
    cachedReadyNetworks().catch(() => []),
    youtubeStats(),
    listVideos('video'),
    postedRays(),
    readTrends({ status: 'posted' }),
  ])
  const stats = [
    [cards.length.toLocaleString('en-US'), 'cards so far'],
    [Number(youtube?.videoCount || 0), 'videos on YouTube'],
    [readersLabel(readers), 'readers by email'],
    [networks.filter((n) => n.ready).length || '', 'places we post every day'],
  ]
  /** Live count on a "What we make" tile, by its link: [number, unit]. None shows while it's zero. */
  const made = {
    '/quotes': [cards.length, 'cards'],
    '/videos': [videos.length, 'stories'],
    '/ray': [rays.length, 'videos'],
    '/trends': [trends.length, 'cards'],
    '/blog': [listBooks().length, 'books'],
  }

  return (
    <Page>
      <PageIntro title={founder.aboutTitle}>{copy.aboutTeaser}</PageIntro>
      <div className="max-w-2xl space-y-5 text-body/80">
        {founder.about.map((p) => (
          <p key={p}>{linkCompany(p, founder.company)}</p>
        ))}
        <p>
          <Link href="/thoughts" className="nav-link text-accent">
            {founder.thoughtsLink}
          </Link>
        </p>
      </div>

      <StatRow stats={stats} />

      <section className="mt-16">
        <SectionHead title="What we make" />
        <ul className="grid gap-4 md:grid-cols-2">
          {founder.makes.map(([title, text, href]) => (
            <li key={title} className="tile">
              <Link href={href} className="heading-sm hover:underline">
                {title}
              </Link>
              {made[href]?.[0] ? <p className="mt-1 font-display text-sm text-accent">{made[href].join(' ')}</p> : null}
              <p className="mt-2 text-body/80">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      {latest.length ? (
        <section className="mt-16">
          <SectionHead title={founder.thoughtsTitle}>
            <Link href="/thoughts" className="nav-link text-accent">
              All thoughts →
            </Link>
          </SectionHead>
          <CardGrid cards={latest.slice(0, 4)} />
        </section>
      ) : null}

      <div className="mt-16 flex flex-wrap gap-x-5 gap-y-2">
        {socials.map(({ href, label }) => (
          <a key={href} href={href} target="_blank" rel="noreferrer" className="nav-link">
            {label}
          </a>
        ))}
      </div>
    </Page>
  )
}
