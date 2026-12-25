import { connectDB } from '@/libs/mongo'
import { getIntegration } from '@/libs/integrations/store'
import { sendHealth } from '@/libs/shal-outreach/store'
import ShalSocialPost from '@/models/ShalSocialPost'
import { readLearn } from '@/libs/shal-learn'
import { bdDate } from '@/libs/shal-today'
import { runAtFor } from '@/libs/shal-social/networks'

const POST = '/dashboard/shal/post'

/** Things on the ShalConnects side that need a person: sign-ins running out, failed posts, nothing scheduled for tomorrow, paused outreach, a Learn streak about to end. */
export async function shalAlerts(now = Date.now()) {
  const out = []

  const linkedin = await getIntegration('shal-linkedin')
  const days = linkedin?.extras?.expiresAt ? Math.ceil((Date.parse(linkedin.extras.expiresAt) - now) / 864e5) : null
  if (linkedin?.accessToken && days !== null && days <= 7) {
    out.push({ variant: days > 0 ? 'warn' : 'danger', label: 'LinkedIn', text: days > 0 ? `Your LinkedIn sign-in ends in ${days} day${days === 1 ? '' : 's'}. Press Reconnect` : 'Your LinkedIn sign-in has expired. Press Reconnect', href: `${POST}#accounts` })
  }

  await connectDB()
  const failed = await ShalSocialPost.countDocuments({ status: 'failed', createdAt: { $gte: new Date(now - 7 * 864e5) } })
  if (failed) out.push({ variant: 'danger', label: 'Post', text: `${failed} personal post${failed === 1 ? '' : 's'} failed. Open it to retry`, href: '/dashboard/shal/content' })

  // A post every day: 24 hours ahead, flag tomorrow's 8 pm run if nothing is scheduled for it.
  const tomorrow = runAtFor(bdDate(new Date(now + 864e5)))
  if (!(await ShalSocialPost.countDocuments({ status: 'pending', runAt: new Date(tomorrow) }))) {
    const day = new Date(tomorrow).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Dhaka' })
    out.push({ variant: 'warn', label: 'Post', text: `No post scheduled for tomorrow (${day}). Schedule one`, href: POST })
  }

  const health = await sendHealth()
  if (health?.paused) out.push({ variant: 'danger', label: 'Outreach', text: `Daily sending is paused: ${health.bad} of the last ${health.window} emails bounced`, href: '/dashboard/outreach' })

  // From 6 pm Bangladesh, a streak that only reaches yesterday ends at midnight unless today's lesson is marked.
  const evening = Number(new Date(now).toLocaleString('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Dhaka' })) >= 18
  const learn = evening ? await readLearn(bdDate(new Date(now))) : null
  if (learn?.streak && !learn.today.some((l) => l.learned)) {
    out.push({ variant: 'warn', label: 'Learn', text: `Today's lesson isn't done. Your ${learn.streak}-day streak ends tonight`, href: '/dashboard/shal' })
  }

  return out
}
