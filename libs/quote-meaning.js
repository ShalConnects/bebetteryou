import { revalidatePath } from 'next/cache'
import { meaning } from '@/config/meaning'
import { askJson } from '@/libs/ai'
import { isQuotePublic } from '@/libs/quote-visibility'
import { appendQuote, readQuotes } from '@/libs/quotes-store'

/** Public cards with words but no note yet, newest first. */
export const needsMeaning = (q) => q.text && !q.meaning && !q.deleted && isQuotePublic(q)

/** Write notes for up to `limit` cards; `dry` returns them without saving (for review). */
export async function fillMeanings({ limit = meaning.perRun, dry = false } = {}) {
  const missing = (await readQuotes()).filter(needsMeaning).sort((a, b) => b.n - a.n)
  const todo = missing.slice(0, limit)
  const done = []
  for (let i = 0; i < todo.length; i += meaning.batch) {
    const chunk = todo.slice(i, i + meaning.batch)
    const prompt = JSON.stringify(chunk.map((q) => ({ id: q.slug, quote: q.text, author: q.author || '' })))
    const { items = [] } = await askJson({ models: meaning.models, system: meaning.system, prompt, maxTokens: 4000 })
    for (const { id, meaning: note } of items) {
      const q = chunk.find((c) => c.slug === id)
      if (!q || !note?.trim()) continue
      if (!dry) await appendQuote({ ...q, meaning: note.trim() })
      done.push({ slug: q.slug, n: q.n, text: q.text, meaning: note.trim() })
    }
  }
  if (!dry && done.length) revalidatePath('/quotes/[slug]', 'page')
  return { written: dry ? 0 : done.length, left: missing.length - (dry ? 0 : done.length), items: done }
}
