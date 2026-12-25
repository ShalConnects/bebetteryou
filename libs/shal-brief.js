import lab from '@/data/motivation-lab.json'
import { readLab } from '@/libs/lab'
import { labReminder } from '@/libs/lab-plan'
import { getSiteUrl } from '@/libs/site-url'
import { ensureLesson } from '@/libs/shal-learn'
import { bdDate, refreshNews } from '@/libs/shal-today'
import { messageTelegram } from '@/libs/social/providers/telegram'
import { resolveTelegramKeys } from '@/libs/integrations/credentials'

const longDay = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Dhaka' })

/** The message: the top headline per news section, today's lesson title and the Lab reminder, with a link to the Today page. */
export function briefText(news, lessons, date = new Date(), labLine = '') {
  const headlines = news.filter((t) => t.items.length).map((t) => `• ${t.label}: ${t.items[0].title}`)
  const lesson = lessons?.[0] ? `\n\nLearn: ${lessons[0].title} (${lessons[0].topic})` : ''
  return `ShalConnects Today, ${longDay.format(date)}\n\n${headlines.join('\n')}${lesson}${labLine ? `\n\n${labLine}` : ''}\n\n${getSiteUrl()}/dashboard/shal`
}

/**
 * Daily run: refresh the news, make today's lesson, and message Sal on Telegram. Only his own chat (matched by
 * name) gets it; others on the alert list, added for trend approvals, never get his personal brief.
 */
export async function sendTodayBrief() {
  const date = bdDate()
  const [news, lessons, progress] = await Promise.all([refreshNews(date), ensureLesson(date).catch(() => []), readLab(date)])
  const me = (await resolveTelegramKeys()).alertChats.find((c) => /s(h)?alauddin/i.test(c.name))
  if (me) await messageTelegram({ text: briefText(news, lessons, new Date(), labReminder(lab.levels, progress)), chatId: me.id })
  return { sections: news.length, lesson: Boolean(lessons.length), telegram: Boolean(me) }
}
