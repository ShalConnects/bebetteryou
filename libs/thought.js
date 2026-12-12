import { founder } from '@/config/site'

/**
 * Shal's Thoughts: cards written by the founder. They have their own numbering (Thought #1, #2…)
 * and stay on the site only: never in the main deck, never posted or emailed.
 */
export const isThought = (q) => String(q?.author || '').trim().toLowerCase() === founder.name.toLowerCase()

/** "#57" or "Thought #3", for the site and dashboard. */
export const cardNumber = (q) => (isThought(q) ? `Thought #${q.n}` : `#${q.n}`)

/** What goes in the card image's corner: the number, or "Thought #3". */
export const cardCorner = (q) => (isThought(q) ? cardNumber(q) : q.n)

/** Slug and image file for card `n`; thoughts get their own (`thought-3`, `thought3.jpg`). */
export const cardId = (n, thought) => (thought ? { slug: `thought-${n}`, file: `thought${n}.jpg` } : { slug: `bby-${n}`, file: `bby${n}.jpg` })
