import { redirect } from 'next/navigation'

/** Insights now is the main view of Audience. */
export default async function AdminAnalyticsPage({ searchParams }) {
  const { range } = (await searchParams) || {}
  redirect(range ? `/dashboard/subscribers?range=${encodeURIComponent(range)}` : '/dashboard/subscribers')
}
