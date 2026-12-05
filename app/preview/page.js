import HomePage from '@/components/site/HomePage'

export const revalidate = 3600

/** Home redesign under review: same data as the live home, consistent sections, Trending + Ray strips. */
export default function PreviewHome() {
  return <HomePage variant="preview" />
}
