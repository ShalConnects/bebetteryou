import { NextResponse } from 'next/server'
import { ideaTags } from '@/config/ideas'
import { requireAdmin } from '@/libs/auth-helpers'
import { withApiLogging } from '@/libs/api-middleware'
import { logError } from '@/libs/logger'
import { saveIdea } from '@/libs/ideas/store'

/** Ideas board: `{ text, tag? }` adds; `{ id, text?, tag?, done?, day?, link?, scheduled?, pinned?, ignored?, delete? }` edits, ticks or removes. */
async function handlePost(request) {
  try {
    const auth = await requireAdmin()
    if (auth instanceof NextResponse) return auth
    const { id, text, tag, done, day, link, scheduled, pinned, ignored, delete: remove } = (await request.json().catch(() => null)) || {}
    if (link && !/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(String(link).trim())) return NextResponse.json({ error: 'That is not a YouTube link' }, { status: 400 })
    const patch = {
      ...(text !== undefined && { text: String(text).trim().slice(0, 500) }),
      ...(tag !== undefined && { tag: ideaTags.includes(tag) ? tag : '' }),
      ...(done !== undefined && { done: Boolean(done) }),
      ...(link !== undefined && { link: String(link).trim() }),
      ...(scheduled !== undefined && { scheduled: Boolean(scheduled) }),
      ...(pinned !== undefined && { pinned: Boolean(pinned) }),
      ...(ignored !== undefined && { ignored: Boolean(ignored) }),
      ...(day !== undefined && { day: /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : '' }),
    }
    if (!id ? !patch.text : patch.text === '') return NextResponse.json({ error: 'Write the idea first' }, { status: 400 })
    const idea = await saveIdea({ id, remove: Boolean(remove), ...patch })
    if (!idea) return NextResponse.json({ error: 'Idea not found. Refresh the page.' }, { status: 404 })
    return NextResponse.json({ idea })
  } catch (error) {
    logError('Idea save failed', error)
    return NextResponse.json({ error: error.message || 'Request failed' }, { status: 500 })
  }
}

export const POST = withApiLogging(handlePost)
