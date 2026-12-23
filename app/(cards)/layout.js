import CardTabs from '@/components/site/CardTabs'
import { Page } from '@/components/site/ui'

/** One frame for /quotes, /trends and /thoughts, so the tabs stay put while the cards change. */
export default function CardsLayout({ children }) {
  return (
    <Page>
      <CardTabs />
      {children}
    </Page>
  )
}
