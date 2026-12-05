import { getUrl } from '@/config/app'
import { listQuotes } from '@/libs/content'
import { postedRays } from './store'

/** Posted Ray videos with their public cards, newest first. */
export async function publicRays() {
  const [rays, quotes] = await Promise.all([postedRays(), listQuotes()])
  const bySlug = Object.fromEntries(quotes.map((q) => [q.slug, q]))
  return rays.map((r) => ({ ...r, quote: bySlug[r.slug] || null }))
}

export const rayPath = (slug) => `/ray/${slug}`

/** schema.org VideoObject so search engines can list the video. */
export const rayVideoJsonLd = (r) => ({
  '@context': 'https://schema.org',
  '@type': 'VideoObject',
  name: `Ray on card #${r.quote?.n ?? ''}`.trim(),
  description: r.script || r.quote?.text || '',
  thumbnailUrl: r.poster,
  contentUrl: r.videoUrl,
  uploadDate: new Date(r.postAt).toISOString(),
  embedUrl: getUrl(rayPath(r.slug)),
})
