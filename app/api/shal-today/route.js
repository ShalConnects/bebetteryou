import { NextResponse } from 'next/server'
import { requireAdmin } from '@/libs/auth-helpers'
import { withApiLogging } from '@/libs/api-middleware'
import { logError } from '@/libs/logger'
import { refreshNews, setGym } from '@/libs/shal-today'

/** ShalConnects Today: `{ action: 'news' }` refetches headlines; `{ note }` checks in at the gym, `{ note: null }` undoes it. */
async function handlePost(request) {
  try {
    const auth = await requireAdmin()
    if (auth instanceof NextResponse) return auth
    const { action, note = '' } = (await request.json().catch(() => null)) || {}
    return NextResponse.json(action === 'news' ? { news: await refreshNews() } : { gym: await setGym(note) })
  } catch (error) {
    logError('ShalConnects Today failed', error)
    return NextResponse.json({ error: error.message || 'Request failed' }, { status: 500 })
  }
}

export const POST = withApiLogging(handlePost)
