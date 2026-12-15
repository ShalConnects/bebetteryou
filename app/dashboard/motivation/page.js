import MotivationLab from '@/components/dashboard/MotivationLab'
import { DashPage } from '@/components/dashboard/ui'
import lab from '@/data/motivation-lab.json'
import { requireAdminPage } from '@/libs/dashboard-auth'

export const metadata = { title: 'Motivation Lab' }

export default async function DashboardMotivationPage() {
  await requireAdminPage()
  return (
    <DashPage title="Motivation Lab" description="Eight ideas from motivation psychology. Read the story, try it, take the quiz, then use it on BeBetterYou.">
      <MotivationLab lab={lab} />
    </DashPage>
  )
}
