import { NextResponse } from 'next/server'
import { requireAdmin } from '@/libs/auth-helpers'
import { withApiLogging } from '@/libs/api-middleware'
import { logError } from '@/libs/logger'
import { withTiktok } from '@/libs/fables/plan'
import { readFableTasks, saveFableTask } from '@/libs/fables/store'

/** Fables reminders: `{ key, link?, done?, tiktok? }` saves a YouTube link, ticks tasks, and marks (time) or unmarks (null) a Short on TikTok. */
async function handlePost(request) {
  try {
    const auth = await requireAdmin()
    if (auth instanceof NextResponse) return auth
    const { key, link, done, tiktok } = (await request.json().catch(() => null)) || {}
    if (!/^(fable|short|whowins)-\d+$/.test(String(key))) return NextResponse.json({ error: 'Bad key' }, { status: 400 })
    if (tiktok && Number.isNaN(Date.parse(tiktok))) return NextResponse.json({ error: 'Bad time' }, { status: 400 })
    const patch = { link, done }
    if (tiktok !== undefined) patch.results = withTiktok((await readFableTasks())[key]?.results, tiktok)
    return NextResponse.json({ task: await saveFableTask(key, patch) })
  } catch (error) {
    logError('Fables save failed', error)
    return NextResponse.json({ error: error.message || 'Request failed' }, { status: 500 })
  }
}

export const POST = withApiLogging(handlePost)
