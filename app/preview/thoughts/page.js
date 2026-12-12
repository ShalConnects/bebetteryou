import CardGrid from '@/components/site/CardGrid'
import { Page, PageIntro } from '@/components/site/ui'
import { founder } from '@/config/site'
import { listThoughts } from '@/libs/content'

export const revalidate = 3600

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
