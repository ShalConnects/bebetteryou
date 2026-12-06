import { getSiteUrl } from '@/libs/site-url'
import { ensureLesson } from '@/libs/shal-learn'
import { bdDate, refreshNews } from '@/libs/shal-today'
import { messageTelegram } from '@/libs/social/providers/telegram'
import { resolveTelegramKeys } from '@/libs/integrations/credentials'

const longDay = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Dhaka' })

/** The message: the top headline per news section and today's lesson title, with a link to the Today page. */
export function briefText(news, lessons, date = new Date()) {
  const headlines = news.filter((t) => t.items.length).map((t) => `• ${t.label}: ${t.items[0].title}`)
  const lesson = lessons?.[0] ? `\n\nLearn: ${lessons[0].title} (${lessons[0].topic})` : ''
  return `ShalConnects Today, ${longDay.format(date)}\n\n${headlines.join('\n')}${lesson}\n\n${getSiteUrl()}/dashboard/shal`
}

/**
 * Daily run: refresh the news, make today's lesson, and message Sal on Telegram. Only the first chat on the
 * alert list gets it (that's Sal); people added later for trend approvals don't get his personal brief.
 */
export async function sendTodayBrief() {
  const date = bdDate()
  const [news, lessons] = await Promise.all([refreshNews(date), ensureLesson(date).catch(() => [])])
  const [me] = (await resolveTelegramKeys()).alertChats
  if (me) await messageTelegram({ text: briefText(news, lessons), chatId: me.id })
  return { sections: news.length, lesson: Boolean(lessons.length), telegram: Boolean(me) }
}
