import Link from 'next/link'

/** Pill row. Items with `href` are links (filters); items with `onClick` are buttons (client). */
export default function Chips({ items, label, className = '' }) {
  return (
    <div className={`flex flex-wrap gap-2.5 ${className}`} role="group" aria-label={label}>
      {items.map(({ key, label: text, href, onClick, active }) => {
        const cls = `chip ${active ? 'chip-on' : ''}`
        return href ? (
          <Link key={key} href={href} className={cls} aria-current={active ? 'true' : undefined}>
            {text}
          </Link>
        ) : (
          <button key={key} type="button" onClick={onClick} className={cls} aria-pressed={Boolean(active)}>
            {text}
          </button>
        )
      })}
    </div>
  )
}
