import ShalPostBoard from '@/components/dashboard/ShalPostBoard'
import { DashPage } from '@/components/dashboard/ui'
import { requireAdminPage } from '@/libs/dashboard-auth'

export const metadata = { title: 'ShalConnects Post' }

export default async function ShalPost() {
  await requireAdminPage()
  return (
    <DashPage title="Post" description="Write for LinkedIn, X and your Facebook Page. Scheduled and past posts are on Content.">
      <ShalPostBoard />
    </DashPage>
  )
}
