import { NextResponse } from 'next/server'
import { requireAdmin } from '@/libs/auth-helpers'
import { withApiLogging } from '@/libs/api-middleware'
import { logError } from '@/libs/logger'
import { hideToday } from '@/libs/dashboard-hidden'

/** Today page: `{ text }` hides that "Needs attention" row until tomorrow (Bangladesh time). */
async function handlePost(request) {
  try {
    const auth = await requireAdmin()
    if (auth instanceof NextResponse) return auth
    const { text } = (await request.json().catch(() => null)) || {}
    if (typeof text !== 'string' || !text || text.length > 300) return NextResponse.json({ error: 'Bad text' }, { status: 400 })
    await hideToday(text)
    return NextResponse.json({ ok: true })
  } catch (error) {
    logError('Hide failed', error)
    return NextResponse.json({ error: error.message || 'Request failed' }, { status: 500 })
  }
}

export const POST = withApiLogging(handlePost)
