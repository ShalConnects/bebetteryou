import { resolveTelegramKeys } from '@/libs/integrations/credentials'
import { answerTelegramTap, clearTelegramButtons, messageTelegram } from '@/libs/social/providers/telegram'
import { updateTrend } from './run'
import { readTrends } from './store'

const done = { approve: 'approved', skip: 'skipped' }

/** A tap on a draft card's Approve or Skip: the first decision wins, and the others on the alert list are told who decided. */
export async function handleTrendTap({ id, message, data }) {
  const { alertChats } = await resolveTelegramKeys()
  const me = alertChats.find((c) => c.id === String(message?.chat?.id))
  const [kind, action, date] = String(data).split(':')
  if (!me || kind !== 'trend' || !done[action]) return answerTelegramTap(id, 'Not available')
  const [row] = await readTrends({ date })
  if (row?.status !== 'draft') return answerTelegramTap(id, row ? `Already ${row.status}` : 'No draft for that day')
  let saved
  try {
    saved = await updateTrend({ date, action })
  } catch (error) {
    return answerTelegramTap(id, error.message)
  }
  const when = saved.status === 'posted' ? ' It is posted now.' : action === 'approve' ? ' It posts at 11 pm.' : ''
  await Promise.allSettled([
    answerTelegramTap(id, `You ${done[action]} it`),
    clearTelegramButtons(me.id, message.message_id),
    ...alertChats
      .filter((c) => c.id !== me.id)
      .map((c) => messageTelegram({ chatId: c.id, text: `${me.name} ${done[action]} today's trend: ${row.topic}.${when}` })),
  ])
}
