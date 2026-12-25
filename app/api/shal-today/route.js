import { NextResponse } from 'next/server'
import { requireAdmin } from '@/libs/auth-helpers'
import { withApiLogging } from '@/libs/api-middleware'
import { logError } from '@/libs/logger'
import { refreshNews, setGym, setWork } from '@/libs/shal-today'
import { markLearned, nextLesson } from '@/libs/shal-learn'
import { sendTodayBrief } from '@/libs/shal-brief'
import { markLab } from '@/libs/lab'

const actions = {
  news: () => refreshNews().then((news) => ({ news })),
  work: ({ done }) => setWork(done).then((work) => ({ work })),
  brief: () => sendTodayBrief(),
  lesson: () => nextLesson().then((lessons) => ({ lessons })),
  learned: ({ i }) => markLearned(i).then(() => ({ ok: true })),
  lab: ({ id, off }) => markLab(id, Boolean(off)),
}

/**
 * ShalConnects Today: `{ action: 'news' }` refetches headlines, `'lesson'` adds a Learn lesson, `'learned', i` marks one, `'lab', id` (`off` to undo) marks a Lab lesson;
 * `{ note }` checks in at the gym, `{ note: null }` undoes it.
 */
async function handlePost(request) {
  try {
    const auth = await requireAdmin()
    if (auth instanceof NextResponse) return auth
    const body = (await request.json().catch(() => null)) || {}
    return NextResponse.json(actions[body.action] ? await actions[body.action](body) : { gym: await setGym(body.note === undefined ? '' : body.note) })
  } catch (error) {
    logError('ShalConnects Today failed', error)
    return NextResponse.json({ error: error.message || 'Request failed' }, { status: 500 })
  }
}

export const POST = withApiLogging(handlePost)
