import { requireAdmin } from '@/libs/auth-helpers'
import { findQuoteAuthor } from '@/libs/quote-author'
import { detectQuotes } from '@/libs/quote-detect'
import { NextResponse } from 'next/server'

/** `{ text }` → Wikiquote author; `{ detect: [texts] }` → AI typo fix, author, tag and theme per quote. */
export async function POST(req) {
  const auth = await requireAdmin()
  if (auth instanceof NextResponse) return auth

  const body = await req.json().catch(() => null)
  if (Array.isArray(body?.detect)) {
    try {
      return NextResponse.json({ detected: await detectQuotes(body.detect.slice(0, 40).map(String)) })
    } catch (err) {
      return NextResponse.json({ error: err.message || 'Detect failed' }, { status: 502 })
    }
  }
  const author = await findQuoteAuthor(body?.text)
  return NextResponse.json({ author })
}
