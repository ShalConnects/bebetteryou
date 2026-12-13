import { NextResponse } from 'next/server'
import { requireAdmin } from '@/libs/auth-helpers'
import { withApiLogging } from '@/libs/api-middleware'
import { logError } from '@/libs/logger'
import { saveFableTask } from '@/libs/fables/store'

/** Fables reminders: `{ key, link?, done? }` saves a YouTube link and/or ticks tasks. */
async function handlePost(request) {
  try {
    const auth = await requireAdmin()
    if (auth instanceof NextResponse) return auth
    const { key, link, done } = (await request.json().catch(() => null)) || {}
    if (!/^(fable|short|whowins)-\d+$/.test(String(key))) return NextResponse.json({ error: 'Bad key' }, { status: 400 })
    return NextResponse.json({ task: await saveFableTask(key, { link, done }) })
  } catch (error) {
    logError('Fables save failed', error)
    return NextResponse.json({ error: error.message || 'Request failed' }, { status: 500 })
  }
}

export const POST = withApiLogging(handlePost)
