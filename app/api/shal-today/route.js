import { NextResponse } from 'next/server'
import { requireAdmin } from '@/libs/auth-helpers'
import { withApiLogging } from '@/libs/api-middleware'
import { logError } from '@/libs/logger'
import { refreshLeads, refreshNews, setGym } from '@/libs/shal-today'
import { markLearned, nextLesson } from '@/libs/shal-learn'

const actions = {
  news: () => Promise.all([refreshNews(), refreshLeads()]).then(([news, leads]) => ({ news, leads })),
  lesson: () => nextLesson().then((lessons) => ({ lessons })),
  learned: ({ i }) => markLearned(i).then(() => ({ ok: true })),
}

/**
 * ShalConnects Today: `{ action: 'news' }` refetches headlines, `'lesson'` adds a Learn lesson, `'learned', i` marks one;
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
