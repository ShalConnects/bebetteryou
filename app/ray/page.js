import Image from 'next/image'
import Link from 'next/link'
import JsonLd from '@/components/site/JsonLd'
import RayVideo from '@/components/site/RayVideo'
import { Page } from '@/components/site/ui'
import { getUrl } from '@/config/app'
import { ray } from '@/config/ray'
import { getQuote } from '@/libs/content'
import { nextRaySlot } from '@/libs/ray/plan'
import { publicRays, rayPath, rayVideoJsonLd } from '@/libs/ray/public'
import { buildMetadata } from '@/libs/seo'

export const revalidate = 3600
export const metadata = buildMetadata({
  title: 'Meet Ray',
  description: 'Ray talks through one of our quote cards in a few seconds, three times a week.',
  url: getUrl('/ray'),
  image: ray.portrait,
})

/** Ray's intro, the newest video playing, then every earlier one. */
export default async function RayPage() {
  const [rays, slot] = await Promise.all([publicRays(), nextRaySlot()])
  const next = slot ? await getQuote(slot.slug) : null
  const [latest, ...older] = rays
  return (
    <Page>
      <header className="mx-auto mb-12 flex max-w-2xl flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
        <Image src={ray.portrait} alt="Ray" width={160} height={160} className="size-32 shrink-0 rounded-full object-cover sm:size-40" priority />
        <div className="space-y-3">
          <h1 className="heading">Meet Ray</h1>
          <p className="lede">
            Three times a week Ray talks through one of our cards in a few seconds. {ray.aiNote} His face and voice are
            generated; the words come from our cards.
          </p>
          <p className="text-sm text-quiet">
            {ray.scheduleNote}
            {next ? (
              <>
                {' '}
                Next:{' '}
                <Link href={`/quotes/${next.slug}`} className="underline-offset-2 hover:underline">
                  #{next.n}
                </Link>
                .
              </>
            ) : null}
          </p>
        </div>
      </header>

      {latest ? (
        <>
          <section className="mx-auto mb-16 max-w-sm" aria-label="Newest video">
            <RayVideo ray={latest} quote={latest.quote} href={rayPath(latest.slug)} featured />
          </section>
          {older.length ? (
            <div className="grid grid-cols-1 gap-10 min-[480px]:grid-cols-2 md:grid-cols-3">
              {older.map((r) => (
                <RayVideo key={r.slug} ray={r} quote={r.quote} href={rayPath(r.slug)} />
              ))}
            </div>
          ) : null}
        </>
      ) : (
        <p className="text-center text-quiet">Ray&rsquo;s first video is on its way.</p>
      )}
      <JsonLd data={rays.map(rayVideoJsonLd)} />
    </Page>
  )
}
