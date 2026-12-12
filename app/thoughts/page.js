import CardGrid from '@/components/site/CardGrid'
import { Page, PageIntro } from '@/components/site/ui'
import { getUrl } from '@/config/app'
import { founder } from '@/config/site'
import { listThoughts } from '@/libs/content'
import { buildMetadata } from '@/libs/seo'

export const revalidate = 3600

export const metadata = buildMetadata({ title: founder.thoughtsTitle, description: founder.thoughtsIntro, url: getUrl('/thoughts') })

/** Shal's Thoughts: cards the founder wrote himself (author = founder.name). */
export default async function ThoughtsPage() {
  const cards = await listThoughts()
  return (
    <Page>
      <PageIntro title={founder.thoughtsTitle}>{founder.thoughtsIntro}</PageIntro>
      {cards.length ? <CardGrid cards={cards} /> : <p className="text-quiet">The first one is on its way.</p>}
    </Page>
  )
}
