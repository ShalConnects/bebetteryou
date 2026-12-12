import { NextResponse } from 'next/server'
import { ideaTags } from '@/config/ideas'
import { requireAdmin } from '@/libs/auth-helpers'
import { withApiLogging } from '@/libs/api-middleware'
import { logError } from '@/libs/logger'
import { saveIdea } from '@/libs/ideas/store'

/** Ideas board: `{ text, tag? }` adds; `{ id, done? , delete? }` ticks or removes. */
async function handlePost(request) {
  try {
    const auth = await requireAdmin()
    if (auth instanceof NextResponse) return auth
    const { id, text, tag, done, delete: remove } = (await request.json().catch(() => null)) || {}
    const note = String(text || '').trim().slice(0, 500)
    if (!id && !note) return NextResponse.json({ error: 'Write the idea first' }, { status: 400 })
    return NextResponse.json({ idea: await saveIdea({ id, text: note, tag: ideaTags.includes(tag) ? tag : '', done, delete: remove }) })
  } catch (error) {
    logError('Idea save failed', error)
    return NextResponse.json({ error: error.message || 'Request failed' }, { status: 500 })
  }
}

export const POST = withApiLogging(handlePost)
