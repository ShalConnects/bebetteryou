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

/** "today", "tomorrow" or the weekday of a coming Ray video, in UTC like its schedule. */
export function rayWhen(at, now = new Date()) {
  const day = (d) => Math.floor(new Date(d).getTime() / 86_400_000)
  const gap = day(at) - day(now)
  return gap === 0 ? 'today' : gap === 1 ? 'tomorrow' : new Date(at).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })
}
