import { getSitemapEntries } from '@/libs/seo'

/** Hourly: new cards and posts dated ahead show up without a deploy. */
export const revalidate = 3600

export default async function sitemap() {
  return getSitemapEntries()
}
