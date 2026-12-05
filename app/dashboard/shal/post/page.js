import ShalPostBoard from '@/components/dashboard/ShalPostBoard'
import { DashPage } from '@/components/dashboard/ui'
import { requireAdminPage } from '@/libs/dashboard-auth'

export const metadata = { title: 'ShalConnects Post' }

export default async function ShalPost() {
  await requireAdminPage()
  return (
    <DashPage title="Post" description="Your personal LinkedIn, X and Facebook Page posts.">
      <ShalPostBoard />
    </DashPage>
  )
}
