import { redirect } from 'next/navigation'

/** Tags and Scripture now open in the Settings side panel. */
export default async function AdminTagsPage({ searchParams }) {
  const { section } = (await searchParams) || {}
  redirect(`/dashboard/integrations?panel=${section === 'scripture' ? 'scripture' : 'tags'}`)
}
