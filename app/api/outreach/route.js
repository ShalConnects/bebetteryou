import { NextResponse } from 'next/server'
import { requireAdmin } from '@/libs/auth-helpers'
import { handleApiError } from '@/libs/api'
import { withApiLogging } from '@/libs/api-middleware'
import { kickCron } from '@/libs/secret'
import {
  createOutreachContact,
  getSendProgress,
  getStatus,
  importCsv,
  listOutreachContacts,
  patchOutreachContact,
  preClean,
  resumeSending,
  tryOnSite,
  previewBatch,
  removeOutreachContact,
  markOutreachReplied,
  resetOutreachSent,
  restoreOutreachContact,
  sendSelfTest,
  sendTodayBatch,
  unsubscribeEmail,
} from '@/libs/shal-outreach/run'
import { findSiteEmails, queueSiteEmails } from '@/libs/shal-outreach/site-email'

export const maxDuration = 300

async function handleGet(request) {
  const auth = await requireAdmin()
  if (auth instanceof NextResponse) return auth
  const url = new URL(request.url)
  const view = url.searchParams.get('view') || 'status'
  if (view === 'preview') return NextResponse.json(await previewBatch())
  if (view === 'send-progress') return NextResponse.json(await getSendProgress())
  if (view === 'contacts') {
    return NextResponse.json(
      await listOutreachContacts({
        q: url.searchParams.get('q') || '',
        filter: url.searchParams.get('filter') || 'all',
        page: Number(url.searchParams.get('page') || 1),
        pageSize: Number(url.searchParams.get('pageSize') || 50),
      })
    )
  }
  return NextResponse.json(await getStatus())
}

async function handlePost(request) {
  try {
    const auth = await requireAdmin()
    if (auth instanceof NextResponse) return auth
    const body = await request.json().catch(() => null)
    const action = String(body?.action || '')
    if (action === 'self') return NextResponse.json(await sendSelfTest())
    if (action === 'send') return NextResponse.json(await sendTodayBatch({ force: Boolean(body?.force) }))
    if (action === 'clean') return NextResponse.json(await preClean())
    // Starts the background check of every not-yet-mailed contact's website (it re-kicks itself until done).
    if (action === 'scan') return NextResponse.json(await kickCron('siteScan=1').then(() => ({ started: true })))
    if (action === 'find-emails') return NextResponse.json(await findSiteEmails({ limit: Number(body?.limit) || 200 }))
    if (action === 'queue-site-emails') return NextResponse.json(await queueSiteEmails({ skip: Array.isArray(body?.skip) ? body.skip : [] }))
    if (action === 'email-status') return NextResponse.json(await (await import('@/libs/shal-outreach/deliver.js')).emailStatus(body?.id))
    if (action === 'try') return NextResponse.json(await tryOnSite(body))
    if (action === 'resume') return NextResponse.json(await resumeSending().then(() => ({ ok: true })))
    if (action === 'import') {
      return NextResponse.json(
        await importCsv(body?.csv, {
          confirmedOptIn: Boolean(body?.confirmedOptIn),
          mode: body?.mode,
        })
      )
    }
    if (action === 'unsubscribe') {
      return NextResponse.json(await unsubscribeEmail(body?.email))
    }
    if (action === 'contact-add') {
      return NextResponse.json(await createOutreachContact({ email: body?.email, name: body?.name }))
    }
    if (action === 'contact-update') {
      return NextResponse.json(
        await patchOutreachContact({
          email: body?.email,
          name: body?.name,
          newEmail: body?.newEmail,
        })
      )
    }
    if (action === 'contact-delete') {
      return NextResponse.json(await removeOutreachContact(body?.email))
    }
    if (action === 'contact-clear-sent') {
      return NextResponse.json(await resetOutreachSent(body?.email))
    }
    if (action === 'contact-replied') {
      return NextResponse.json(await markOutreachReplied(body?.email, body?.replied !== false))
    }
    if (action === 'contact-resubscribe') {
      return NextResponse.json(await restoreOutreachContact(body?.email))
    }
    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (error) {
    return handleApiError(error)
  }
}

export const GET = withApiLogging(handleGet)
export const POST = withApiLogging(handlePost)
