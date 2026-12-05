import { connectDB } from '@/libs/mongo'
import { getIntegration } from '@/libs/integrations/store'
import { sendHealth } from '@/libs/shal-outreach/store'
import ShalSocialPost from '@/models/ShalSocialPost'

const POST = '/dashboard/shal/post'

/** Things on the ShalConnects side that need a person: sign-ins running out, failed posts, paused outreach. */
export async function shalAlerts(now = Date.now()) {
  const out = []

  const linkedin = await getIntegration('shal-linkedin')
  const days = linkedin?.extras?.expiresAt ? Math.ceil((Date.parse(linkedin.extras.expiresAt) - now) / 864e5) : null
  if (linkedin?.accessToken && days !== null && days <= 7) {
    out.push({ variant: days > 0 ? 'warn' : 'danger', label: 'LinkedIn', text: days > 0 ? `Your LinkedIn sign-in ends in ${days} day${days === 1 ? '' : 's'}. Press Reconnect` : 'Your LinkedIn sign-in has expired. Press Reconnect', href: POST })
  }

  await connectDB()
  const failed = await ShalSocialPost.countDocuments({ status: 'failed', createdAt: { $gte: new Date(now - 7 * 864e5) } })
  if (failed) out.push({ variant: 'danger', label: 'Post', text: `${failed} personal post${failed === 1 ? '' : 's'} failed. Retry from the Post page`, href: POST })

  const health = await sendHealth()
  if (health?.paused) out.push({ variant: 'danger', label: 'Outreach', text: `Daily sending is paused: ${health.bad} of the last ${health.window} emails bounced`, href: '/dashboard/outreach' })

  return out
}
