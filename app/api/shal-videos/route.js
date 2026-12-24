import { NextResponse } from 'next/server'
import { requireAdmin } from '@/libs/auth-helpers'
import { withApiLogging } from '@/libs/api-middleware'
import { logError } from '@/libs/logger'
import { deleteVideo, saveVideo } from '@/libs/shal-content/store'

/** ShalConnects videos: `{ action: 'delete', id }` removes one; anything else adds or updates (`id`) one. */
async function handlePost(request) {
  try {
    const auth = await requireAdmin()
    if (auth instanceof NextResponse) return auth
    const { action, ...video } = (await request.json().catch(() => null)) || {}
    if (action === 'delete') {
      await deleteVideo(video.id)
      return NextResponse.json({ ok: true })
    }
    return NextResponse.json({ video: await saveVideo(video) })
  } catch (error) {
    if (!error.status) logError('ShalConnects video save failed', error)
    return NextResponse.json({ error: error.message || 'Request failed' }, { status: error.status || 500 })
  }
}

export const POST = withApiLogging(handlePost)
