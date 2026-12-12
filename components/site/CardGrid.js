import TableCard, { tiltAt } from '@/components/site/TableCard'

/** Tilted card grid linking to each card's page (theme pages, Thoughts, About). */
export default function CardGrid({ cards }) {
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6">
      {cards.map((q, i) => (
        <li key={q.slug}>
          <TableCard quote={q} href={`/quotes/${q.slug}`} tilt={tiltAt(i)} number />
        </li>
      ))}
    </ul>
  )
}
