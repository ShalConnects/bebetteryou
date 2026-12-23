import { redirect } from 'next/navigation'
import { experimentHref } from '@/config/dashboard'

/** Moved into Settings, under Experiment. */
export default function DashboardIdeasPage() {
  redirect(experimentHref)
}
