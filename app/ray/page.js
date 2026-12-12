import Image from 'next/image'
import JsonLd from '@/components/site/JsonLd'
import { rayTile } from '@/components/site/RayStrip'
import SocialIcon from '@/components/site/SocialIcon'
import { Page, PageIntro } from '@/components/site/ui'
import { getUrl } from '@/config/app'
import { ray } from '@/config/ray'
import { socials } from '@/config/site'
import { nextRaySlot } from '@/libs/ray/plan'
import { publicRays, rayVideoJsonLd, rayWhen } from '@/libs/ray/public'
import { buildMetadata } from '@/libs/seo'

export const revalidate = 3600
export const metadata = buildMetadata({
  title: 'Meet Ray',
  description: 'Ray talks through one of our quote cards in a few seconds, three times a week.',
  url: getUrl('/ray'),
  image: ray.portrait,
})

/** BeBetterYou's accounts that carry Ray's videos. */
const watchOn = socials.filter((s) => ray.networks.includes(s.id))

/** Laid out like About: intro, story and one compact facts line, then every video as a tile, newest first. */
export default async function RayPage() {
  const [rays, slot] = await Promise.all([publicRays(), nextRaySlot()])

  return (
    <Page>
      <PageIntro title="Meet Ray">Three times a week Ray talks through one of our cards in a few seconds.</PageIntro>
      <div className="max-w-2xl space-y-5 text-body/80">
        {ray.about.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
      <p className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-3 text-sm text-quiet">
        <Image src={ray.portrait} alt="Ray" width={48} height={48} className="size-12 rounded-full object-cover" priority />
        {rays.length ? <span className="text-paper">{rays.length} videos</span> : null}
        <span>{slot ? `Next: ${rayWhen(slot.at)}, ${ray.nextTime}` : ray.scheduleNote}</span>
        <span className="flex items-center gap-3">
          Watch on
          {watchOn.map(({ id, href, label }) => (
            <a key={id} href={href} target="_blank" rel="noreferrer" aria-label={`BeBetterYou on ${label}`} className="hover:text-paper">
              <SocialIcon id={id} />
            </a>
          ))}
        </span>
      </p>

      {rays.length ? (
        <section className="mt-16">
          <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-5">
            {rays.map((r, i) => (
              <li key={r.slug}>{rayTile(r, i, `/ray/${r.slug}`)}</li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="mt-16 text-quiet">Ray&rsquo;s first video is on its way.</p>
      )}
      <JsonLd data={rays.map(rayVideoJsonLd)} />
    </Page>
  )
}
