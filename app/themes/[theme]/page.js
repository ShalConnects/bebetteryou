import { notFound } from 'next/navigation'
import Chips from '@/components/site/Chips'
import { RelatedBooks } from '@/components/site/RelatedContent'
import SectionHead from '@/components/site/SectionHead'
import SignupTile from '@/components/site/SignupTile'
import TableCard, { tiltAt } from '@/components/site/TableCard'
import { Page } from '@/components/site/ui'
import { appConfig, getUrl } from '@/config/app'
import { allThemes, themeCopy, themeHref, themeLabel } from '@/config/themes'
import { buildMetadata } from '@/libs/seo'
import { passageTraditions, themeContext } from '@/libs/theme-pages'

export const revalidate = 86400

export const generateStaticParams = () => allThemes.map((theme) => ({ theme }))

const title = (theme) => `Quotes about ${themeLabel(theme).toLowerCase()}`

export async function generateMetadata({ params }) {
  const { theme } = await params
  if (!allThemes.includes(theme)) return buildMetadata({ title: 'Theme' })
  return buildMetadata({ title: title(theme), description: `${themeCopy[theme][0]} Free quote cards to save and share.`, url: getUrl(themeHref(theme)) })
}

/** One search-friendly page per theme: its cards, the theme in each tradition, books, and a signup. */
export default async function ThemePage({ params }) {
  const { theme } = await params
  if (!allThemes.includes(theme)) notFound()
  const { cards, passages, books } = await themeContext(theme)
  const label = themeLabel(theme)

  return (
    <Page>
      <SectionHead as="h1" title={title(theme)} sub={themeCopy[theme][0]} />
      <Chips label="Themes" className="mb-10" items={allThemes.map((t) => ({ key: t, label: themeLabel(t), href: themeHref(t), active: t === theme }))} />
      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6">
        {cards.slice(0, 24).map((q, i) => (
          <li key={q.slug}>
            <TableCard quote={q} href={`/quotes/${q.slug}`} tilt={tiltAt(i)} number />
          </li>
        ))}
      </ul>

      <section className="mt-16">
        <SectionHead title={`${label} in every tradition`} />
        <ul className="grid gap-4 md:grid-cols-2">
          {passageTraditions.map((t) => {
            const [p] = passages(t.id)
            return p ? (
              <li key={t.id} className="tile">
                <p className="kicker">{t.label}</p>
                <p className="mt-2 text-body/90">“{p.text}”</p>
                <p className="mt-2 text-sm text-quiet">— {p.ref}</p>
              </li>
            ) : null
          })}
        </ul>
      </section>

      <div className="mt-16 grid gap-8 md:grid-cols-2">
        {appConfig.features.enableBooks ? <RelatedBooks books={books} /> : null}
        <SignupTile />
      </div>
    </Page>
  )
}
