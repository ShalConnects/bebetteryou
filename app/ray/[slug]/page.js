import Link from 'next/link'
import { notFound } from 'next/navigation'
import JsonLd from '@/components/site/JsonLd'
import RayVideo from '@/components/site/RayVideo'
import { Page } from '@/components/site/ui'
import { getUrl } from '@/config/app'
import { publicRays, rayPath, rayVideoJsonLd } from '@/libs/ray/public'
import { buildMetadata } from '@/libs/seo'

export const revalidate = 3600

const findRay = async (slug) => (await publicRays()).find((r) => r.slug === slug)

export async function generateMetadata({ params }) {
  const r = await findRay((await params).slug)
  if (!r) return {}
  return buildMetadata({
    title: `Ray on card #${r.quote?.n ?? ''}`,
    description: r.script || r.quote?.text,
    url: getUrl(rayPath(r.slug)),
    image: r.poster,
  })
}

/** One Ray video with its words, its card, and the next/previous video. */
export default async function RayVideoPage({ params }) {
  const { slug } = await params
  const rays = await publicRays()
  const i = rays.findIndex((r) => r.slug === slug)
  if (i < 0) notFound()
  const r = rays[i]
  const [newer, older] = [rays[i - 1], rays[i + 1]]
  return (
    <Page>
      <article className="mx-auto max-w-sm space-y-6">
        <h1 className="heading text-center">Ray on card #{r.quote?.n}</h1>
        <RayVideo ray={r} quote={r.quote} />
        <nav className="flex justify-between text-sm text-quiet">
          {older ? <Link href={rayPath(older.slug)}>← Earlier</Link> : <span />}
          <Link href="/ray">All of Ray</Link>
          {newer ? <Link href={rayPath(newer.slug)}>Newer →</Link> : <span />}
        </nav>
      </article>
      <JsonLd data={rayVideoJsonLd(r)} />
    </Page>
  )
}
