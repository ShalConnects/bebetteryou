import { NextResponse } from 'next/server'
import { logError } from '@/libs/logger'
import { telegramWebhookSecret } from '@/libs/social/providers/telegram'
import { handleTrendTap } from '@/libs/trends/telegram-approve'

export const runtime = 'nodejs'
export const maxDuration = 60

/** Telegram button taps. Only calls carrying our secret are accepted; always answers 200 so Telegram does not resend. */
export async function POST(request) {
  const secret = telegramWebhookSecret()
  if (!secret || request.headers.get('x-telegram-bot-api-secret-token') !== secret) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  const { callback_query: tap } = (await request.json().catch(() => null)) || {}
  if (tap) await handleTrendTap(tap).catch((error) => logError('Telegram tap failed', error))
  return NextResponse.json({ ok: true })
}
