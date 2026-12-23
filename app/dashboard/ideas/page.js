import IdeaBoard from '@/components/dashboard/IdeaBoard'
import { DashPage, DashPanel } from '@/components/dashboard/ui'
import { requireAdminPage } from '@/libs/dashboard-auth'
import { ytTrends } from '@/config/yt-trends'
import { readIdeas } from '@/libs/ideas/store'

export const metadata = { title: 'Ideas' }
export const dynamic = 'force-dynamic'

export default async function DashboardIdeasPage() {
  await requireAdminPage()
  return (
    <DashPage>
      <DashPanel>
        {/* YT trend chats are managed in the Content page's YT trend panel, not jotted here. */}
        <IdeaBoard ideas={(await readIdeas()).filter((i) => i.tag !== ytTrends.tag)} />
      </DashPanel>
    </DashPage>
  )
}
