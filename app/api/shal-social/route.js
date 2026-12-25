import { NextResponse } from 'next/server'
import { requireAdmin } from '@/libs/auth-helpers'
import { withApiLogging } from '@/libs/api-middleware'
import { logError } from '@/libs/logger'
import { accountStatus, cancelPost, connectAccount, createPost, deleteDraft, getDraft, listPosts, markPosted, markYoutube, pickPage, quickPost, retryPost, saveDraft } from '@/libs/shal-social/run'

export const maxDuration = 60

const fail = (error) => {
  if (!error.status) logError('Personal social API failed', error)
  return NextResponse.json({ error: error.message || 'Request failed' }, { status: error.status || 500 })
}

async function handleGet() {
  try {
    const auth = await requireAdmin()
    if (auth instanceof NextResponse) return auth
    return NextResponse.json({ accounts: await accountStatus(), posts: await listPosts() })
  } catch (error) {
    return fail(error)
  }
}

async function handlePost(request) {
  try {
    const auth = await requireAdmin()
    if (auth instanceof NextResponse) return auth
    const body = (await request.json().catch(() => null)) || {}
    if (body.action === 'pick-page') return NextResponse.json({ accounts: await pickPage(body.pageId) })
    if (body.action === 'connect') return NextResponse.json({ accounts: await connectAccount(body.network, body.values) })
    if (body.action === 'post') return NextResponse.json({ post: await createPost(body) })
    if (body.action === 'quick-post') return NextResponse.json({ post: await quickPost(body) })
    if (body.action === 'draft') return NextResponse.json({ post: await saveDraft(body) })
    if (body.action === 'get-draft') return NextResponse.json({ draft: await getDraft(body.id) })
    if (body.action === 'delete-draft') {
      await deleteDraft(body.id)
      return NextResponse.json({ ok: true })
    }
    if (body.action === 'mark-posted') return NextResponse.json({ post: await markPosted(body.id, body.url) })
    if (body.action === 'retry') return NextResponse.json({ post: await retryPost(body.id) })
    if (body.action === 'mark-youtube') {
      await markYoutube(body.id, body.ok)
      return NextResponse.json({ ok: true })
    }
    if (body.action === 'cancel') {
      await cancelPost(body.id)
      return NextResponse.json({ ok: true })
    }
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (error) {
    return fail(error)
  }
}

export const GET = withApiLogging(handleGet)
export const POST = withApiLogging(handlePost)
