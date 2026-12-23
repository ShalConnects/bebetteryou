import MilestoneCard from '@/components/dashboard/MilestoneCard'
import { DashPage } from '@/components/dashboard/ui'
import { requireAdminPage } from '@/libs/dashboard-auth'
import { milestoneBoard } from '@/libs/milestones'

export const metadata = { title: 'Milestones' }
export const dynamic = 'force-dynamic'

export default async function MilestonesPage() {
  await requireAdminPage()
  const board = await milestoneBoard()
  return (
    <DashPage title="Milestones" description="The numbers that tell you it is working. Every step you pass is saved with its day, and you get a Telegram message.">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {board.map((m) => (
          <MilestoneCard key={m.id} {...m} />
        ))}
      </div>
    </DashPage>
  )
}
