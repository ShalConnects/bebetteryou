import IdeaBoard from '@/components/dashboard/IdeaBoard'
import { DashPage, DashPanel } from '@/components/dashboard/ui'
import { requireAdminPage } from '@/libs/dashboard-auth'
import { readIdeas } from '@/libs/ideas/store'

export const metadata = { title: 'Ideas' }
export const dynamic = 'force-dynamic'

export default async function DashboardIdeasPage() {
  await requireAdminPage()
  return (
    <DashPage title="Ideas" description="Short notes for the site. Open ideas stay on top; ticked ones move down.">
      <DashPanel>
        <IdeaBoard ideas={await readIdeas()} />
      </DashPanel>
    </DashPage>
  )
}
