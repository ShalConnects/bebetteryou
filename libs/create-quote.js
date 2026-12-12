import { resolveKnownTheme } from '@/libs/tag-lane'
import { cardRevision, renderQuoteCard } from './quote-card.mjs'
import { saveQuoteImage } from './quote-assets'
import { normalizeAuthor } from './quote-text'
import { appendQuote, nextQuoteN, readQuotes } from './quotes-store'
import { readTags, tagNames } from './tags-store'
import { cardCorner, cardId, isThought } from './thought'

/** Render card + persist image & catalog. Newsletter is manual (digest), not here. */
export async function createQuote({ text, author = '', tags = [], theme = '' }) {
  const quotes = await readQuotes()
  const credit = normalizeAuthor(author)
  /** Thoughts count separately (Thought #1, #2…) and go on the site at once, without posting. */
  const thought = isThought({ author: credit })
  const n = nextQuoteN(quotes.filter((q) => isThought(q) === thought))
  const { slug, file } = cardId(n, thought)
  const tagRows = await readTags()
  const catalog = tagNames(tagRows)
  const knownTags = tags.filter((t) => catalog.includes(t))
  const src = await saveQuoteImage(
    file,
    await renderQuoteCard({ n: cardCorner({ n, author: credit }), text, author: credit, tags: knownTags })
  )
  const known = resolveKnownTheme(theme, tagRows)

  const quote = {
    slug,
    n,
    src,
    text,
    author: credit,
    tags: knownTags,
    rev: cardRevision,
    /** Off the site until Post now or a schedule goes live; thoughts are on the site straight away. */
    status: thought ? 'published' : 'draft',
    createdAt: new Date().toISOString(),
    ...(known ? { theme: known } : {}),
  }
  await appendQuote(quote)
  return quote
}
