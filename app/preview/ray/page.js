import Image from 'next/image'
import JsonLd from '@/components/site/JsonLd'
import { RayShowcase } from '@/components/site/RayStrip'
import SocialIcon from '@/components/site/SocialIcon'
import { Page } from '@/components/site/ui'
import { ray } from '@/config/ray'
import { socials } from '@/config/site'
import { nextRaySlot } from '@/libs/ray/plan'
import { publicRays, rayVideoJsonLd, rayWhen } from '@/libs/ray/public'

export const revalidate = 3600

/** Where Ray's videos go that people can follow. */
const follow = socials.filter((s) => ray.networks.includes(s.id))

/** Ray's intro with follow links and when the next video lands, then the newest video and the rest as tiles. */
export default async function RayPreviewPage() {
  const [rays, slot] = await Promise.all([publicRays(), nextRaySlot()])
  return (
    <Page>
      <header className="mx-auto mb-14 flex max-w-2xl flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
        <Image src={ray.portrait} alt="Ray" width={160} height={160} className="size-32 shrink-0 rounded-full object-cover sm:size-40" priority />
        <div className="space-y-3">
          <h1 className="heading">Meet Ray</h1>
          <p className="lede">
            Three times a week Ray talks through one of our cards in a few seconds. {ray.aiNote} His face and voice are generated; the words come from our
            cards.
          </p>
          <p className="text-sm text-paper">{slot ? `Next video: ${rayWhen(slot.at)} at ${ray.nextTime}.` : ray.scheduleNote}</p>
          <p className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
            <span className="text-xs uppercase tracking-[0.15em] text-quiet">Follow Ray</span>
            {follow.map(({ id, href, label }) => (
              <a key={id} href={href} target="_blank" rel="noreferrer" aria-label={`Ray on ${label}`} className="text-quiet hover:text-paper">
                <SocialIcon id={id} />
              </a>
            ))}
          </p>
        </div>
      </header>
      {rays.length ? <RayShowcase rays={rays} /> : <p className="text-center text-quiet">Ray&rsquo;s first video is on its way.</p>}
      <JsonLd data={rays.map(rayVideoJsonLd)} />
    </Page>
  )
}
