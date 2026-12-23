import { NextResponse } from 'next/server'
import { requireAdmin } from '@/libs/auth-helpers'
import { withApiLogging } from '@/libs/api-middleware'
import { logError } from '@/libs/logger'
import { withTiktok } from '@/libs/fables/plan'
import { cancelTiktok, scheduleTiktok } from '@/libs/social/providers/zernio'
import { readFableTasks, saveFableTask } from '@/libs/fables/store'

/** Fables reminders: `{ key, link?, done?, tiktok?, tiktokPost? }` saves a YouTube link, ticks tasks, marks (time) or unmarks (null) a Short on TikTok,
 * or schedules the Short on TikTok itself through Zernio (`tiktokPost: { at, caption }`). Unmarking one Zernio holds cancels it there first. */
async function handlePost(request) {
  try {
    const auth = await requireAdmin()
    if (auth instanceof NextResponse) return auth
    const { key, link, done, tiktok, tiktokPost } = (await request.json().catch(() => null)) || {}
    if (!/^(fable|short|whowins)-\d+$/.test(String(key))) return NextResponse.json({ error: 'Bad key' }, { status: 400 })
    if (tiktok && Number.isNaN(Date.parse(tiktok))) return NextResponse.json({ error: 'Bad time' }, { status: 400 })
    const task = (await readFableTasks())[key]
    if (tiktokPost) {
      const { at, caption } = tiktokPost
      if (!/^short-\d+$/.test(key) || !task?.videoUrl) return NextResponse.json({ error: 'No video file for this Short' }, { status: 400 })
      if (!(Date.parse(at) > Date.now() + 5 * 60000)) return NextResponse.json({ error: 'Pick a time at least 5 minutes ahead' }, { status: 400 })
      if ((task.results || []).some((r) => r.id === 'tiktok' && r.ok)) return NextResponse.json({ error: 'Already marked on TikTok' }, { status: 409 })
      const postId = await scheduleTiktok({ videoUrl: task.videoUrl, caption: String(caption || '').slice(0, 2200), at })
      return NextResponse.json({ task: await saveFableTask(key, { results: withTiktok(task.results, at, postId) }) })
    }
    const patch = { link, done }
    if (tiktok !== undefined) {
      const held = tiktok ? '' : (task?.results || []).find((r) => r.id === 'tiktok')?.postId
      if (held) await cancelTiktok(held)
      patch.results = withTiktok(task?.results, tiktok)
    }
    return NextResponse.json({ task: await saveFableTask(key, patch) })
  } catch (error) {
    logError('Fables save failed', error)
    return NextResponse.json({ error: error.message || 'Request failed' }, { status: 500 })
  }
}

export const POST = withApiLogging(handlePost)
