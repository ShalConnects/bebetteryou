import { NextResponse } from 'next/server'
import { requireAdmin } from '@/libs/auth-helpers'
import { withApiLogging } from '@/libs/api-middleware'
import { logError } from '@/libs/logger'
import { setGym } from '@/libs/shal-today'

/** ShalConnects Today → gym check-in: `{ note }` checks in, `{ note: null }` undoes it. */
async function handlePost(request) {
  try {
    const auth = await requireAdmin()
    if (auth instanceof NextResponse) return auth
    const { note = '' } = (await request.json().catch(() => null)) || {}
    return NextResponse.json({ gym: await setGym(note) })
  } catch (error) {
    logError('Gym check-in failed', error)
    return NextResponse.json({ error: error.message || 'Request failed' }, { status: 500 })
  }
}

export const POST = withApiLogging(handlePost)
