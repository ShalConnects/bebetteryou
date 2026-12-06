import { NextResponse } from 'next/server'
import { requireAdmin } from '@/libs/auth-helpers'
import { fillMeanings } from '@/libs/quote-meaning'

export const maxDuration = 300

/** Admin: write "What it means" notes. `{ dry: true }` previews without saving; `limit` caps the run. */
export async function POST(req) {
  const auth = await requireAdmin()
  if (auth instanceof NextResponse) return auth
  const { dry, limit } = (await req.json().catch(() => null)) || {}
  try {
    return NextResponse.json(await fillMeanings({ dry: Boolean(dry), ...(limit ? { limit: Number(limit) } : {}) }))
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
