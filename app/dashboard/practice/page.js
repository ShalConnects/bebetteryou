import { redirect } from 'next/navigation'

/** Practice now opens in the Settings side panel. */
export default function DashboardPracticePage() {
  redirect('/dashboard/integrations?panel=practice')
}
