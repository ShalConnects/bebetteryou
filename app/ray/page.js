import Image from 'next/image'
import JsonLd from '@/components/site/JsonLd'
import RayVideo from '@/components/site/RayVideo'
import { Page, PageIntro } from '@/components/site/ui'
import { getUrl } from '@/config/app'
import { ray } from '@/config/ray'
import { listQuotes } from '@/libs/content'
import { postedRays } from '@/libs/ray/store'
import { buildMetadata } from '@/libs/seo'

export const revalidate = 3600
export const metadata = buildMetadata({
  title: 'Meet Ray',
  description: 'Ray talks through one of our quote cards in a few seconds, three times a week.',
  url: getUrl('/ray'),
  image: ray.portrait,
})

/** Ray's intro and every posted Ray video, newest first. */
export default async function RayPage() {
  const [rays, quotes] = await Promise.all([postedRays(), listQuotes()])
  const bySlug = Object.fromEntries(quotes.map((q) => [q.slug, q]))
  return (
    <Page>
      <PageIntro srTitle="Meet Ray">
        Three times a week Ray talks through one of our cards in a few seconds. {ray.aiNote} His face and voice are
        generated; the words come from our cards.
      </PageIntro>
      <Image src={ray.portrait} alt="Ray" width={160} height={160} className="mx-auto mb-10 size-40 rounded-full object-cover" priority />
      {rays.length ? (
        <div className="grid grid-cols-1 gap-10 min-[480px]:grid-cols-2 md:grid-cols-3">
          {rays.map((r) => (
            <RayVideo key={r.slug} ray={r} quote={bySlug[r.slug]} />
          ))}
        </div>
      ) : (
        <p className="text-center text-quiet">Ray&rsquo;s first video is on its way.</p>
      )}
      <JsonLd
        data={rays.map((r) => ({
          '@context': 'https://schema.org',
          '@type': 'VideoObject',
          name: `Ray on card #${bySlug[r.slug]?.n ?? ''}`.trim(),
          description: bySlug[r.slug]?.text || r.script,
          thumbnailUrl: r.poster,
          contentUrl: r.videoUrl,
          uploadDate: new Date(r.postAt).toISOString(),
          embedUrl: getUrl(`/ray#${r.slug}`),
        }))}
      />
    </Page>
  )
}
