import { NextResponse } from 'next/server'
import { requireAdmin } from '@/libs/auth-helpers'
import { withApiLogging } from '@/libs/api-middleware'
import { logError } from '@/libs/logger'
import { runYtTrends } from '@/libs/yt-trends/run'

export const maxDuration = 120

/** "Find now" in Content → YT trend. */
async function handlePost() {
  try {
    const auth = await requireAdmin()
    if (auth instanceof NextResponse) return auth
    return NextResponse.json(await runYtTrends())
  } catch (error) {
    logError('YT trend find failed', error)
    return NextResponse.json({ error: error.message || 'Request failed' }, { status: 500 })
  }
}

export const POST = withApiLogging(handlePost)
