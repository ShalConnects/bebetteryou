import { requireAdmin } from '@/libs/auth-helpers'
import { assertQuoteFits } from '@/libs/quote-card.mjs'
import { createQuote } from '@/libs/create-quote'
import { normalizeQuoteText } from '@/libs/quote-text'
import { nextQuoteN, readQuotes } from '@/libs/quotes-store'
import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'

/** Save a card. Newsletter digests are sent manually from Subscribers — not here. */
export const maxDuration = 60

export async function GET(req) {
  const auth = await requireAdmin()
  if (auth instanceof NextResponse) return auth
  const quotes = await readQuotes()
  /** `?oneLetter=1`: cards whose first word is one letter ("A cup…"), to redraw after the drop-cap spacing fix. */
  if (new URL(req.url).searchParams.get('oneLetter')) return NextResponse.json(quotes.filter((q) => /^\s*\S\s/.test(q.text || '')).map((q) => q.slug))
  return NextResponse.json({ next: nextQuoteN(quotes) })
}

export async function POST(req) {
  const auth = await requireAdmin()
  if (auth instanceof NextResponse) return auth

  const body = await req.json().catch(() => null)

  try {
    const text = normalizeQuoteText(body?.text)
    assertQuoteFits(text)
    const quote = await createQuote({
      text,
      author: body.author,
      tags: Array.isArray(body.tags) ? body.tags : [],
      theme: body.theme,
    })

    revalidatePath('/quotes')
    revalidatePath(`/quotes/${quote.slug}`)
    revalidatePath('/')
    /** A Shal's Thought shows on these at once. */
    revalidatePath('/thoughts')
    revalidatePath('/about')

    return NextResponse.json(quote, { status: 201 })
  } catch (err) {
    const bad =
      err.message === 'text required' ||
      err.message?.includes('characters') ||
      err.message?.includes('lines')
    return NextResponse.json({ error: err.message || 'Failed to create quote' }, { status: bad ? 400 : 500 })
  }
}
