import Link from 'next/link'
import { copy } from '@/config/site'
import SectionHead from './SectionHead'
import TableCard, { tiltAt } from './TableCard'

const card = (q, i, href) => <TableCard quote={q} href={href} tilt={tiltAt(i)} number />

/** Sideways row of cards (or anything `render` draws). Defaults suit the homepage; pages pass their own title and links. */
export default function DeckStrip({
  items,
  title = copy.homeDeckTitle,
  allHref = '/quotes',
  allLabel = copy.homeDeckAll,
  hrefFor = (q) => `/quotes/${q.slug}`,
  render = card,
}) {
  if (!items.length) return null
  return (
    <section className="border-t border-line">
      <div className="pb-12 pt-16 md:pb-16 md:pt-24">
        <div className="inset-x-page">
          <div className="shell-inner">
            <SectionHead title={title}>
              <Link href={allHref} className="nav-link text-accent">
                {allLabel} →
              </Link>
            </SectionHead>
          </div>
        </div>
        <ul className="strip">
          {items.map((q, i) => (
            <li key={q.slug || q.date || q.href} className="strip-item">
              {render(q, i, hrefFor(q))}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
