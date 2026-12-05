import HomePage from '@/components/site/HomePage'
import { getUrl } from '@/config/app'
import { buildMetadata } from '@/libs/seo'

export const revalidate = 3600

export const metadata = buildMetadata({ url: getUrl('/') })

export default function Home() {
  return <HomePage />
}
