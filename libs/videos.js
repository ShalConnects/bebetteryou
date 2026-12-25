import fables from '@/data/fables.json'
import whoWins from '@/data/whowins.json'
import { postForVideo } from '@/libs/blog'
import { postHref } from '@/libs/blog-url'
import { isLive, shortSlots } from '@/libs/fables/plan'
import { readFableTasks } from '@/libs/fables/store'
import { readIdeas } from '@/libs/ideas/store'
import { postedRays } from '@/libs/ray/store'
import { uploadKit, ytChatIdeas } from '@/libs/yt-trends/plan'

export const videoPageSize = 15

export const videoKinds = [
  { id: 'video', label: 'Videos' },
  { id: 'short', label: 'Shorts' },
]

/** /videos with only the options that differ from the defaults (Videos, newest, page 1). */
export function videosHref({ type = 'video', sort = 'newest', page = 1 } = {}) {
  const q = new URLSearchParams()
  if (type === 'short') q.set('type', 'shorts')
  if (sort !== 'newest') q.set('sort', sort)
  if (page > 1) q.set('page', page)
  const qs = q.toString()
  return qs ? `/videos?${qs}` : '/videos'
}

export function videosTitle({ type, sort, page }) {
  const parts = [type === 'short' ? 'Shorts' : 'Videos']
  if (sort === 'oldest') parts.push('Oldest')
  if (page > 1) parts.push(`Page ${page}`)
  return parts.join(' — ')
}

export const videoId = (link = '') => link.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/)?.[1]

/** YouTube id of a long video by its number in data/fables.json, or null until it's live with a saved link. */
export async function longVideoId(n, now = new Date()) {
  const video = fables.fables.find((f) => f.n === n)
  if (!video || !isLive(video.liveAt, now)) return null
  const tasks = await readFableTasks().catch(() => ({}))
  return videoId(tasks[`fable-${n}`]?.link) || null
}

/** One tile, or null while it has no YouTube link yet or isn't live. `kind` is 'video' (16:9) or 'short' (9:16). */
function tile(kind, title, at, link, now) {
  const id = videoId(link)
  return id && isLive(at, now) ? { kind, title, at, href: link, thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` } : null
}

/** Every live video and Short on YouTube, newest first: fables and trend stories, their Shorts, Who Wins, Ray and the YT chat Shorts (11 pm Bangladesh). */
export async function listVideos(kind, now = new Date()) {
  const [tasks, rays, ideas] = await Promise.all([readFableTasks(), postedRays(), readIdeas()])
  const byN = Object.fromEntries(fables.fables.map((f) => [f.n, f]))
  const all = [
    ...fables.fables.map((f) => {
      const v = tile('video', f.name, f.liveAt, tasks[`fable-${f.n}`]?.link, now)
      const post = v && postForVideo(f.n)
      return post ? { ...v, story: postHref(post.slug) } : v
    }),
    ...shortSlots(fables).map((s) => tile('short', s.title, s.publishAt, tasks[`short-${s.n}`]?.link, now)),
    ...whoWins.episodes.map((e) => tile('short', `Who Wins? ${e.name}`, e.liveAt, tasks[`whowins-${e.n}`]?.link || e.link, now)),
    ...ytChatIdeas(ideas)
      .filter((i) => i.day)
      .map((i) => tile('short', uploadKit(i.text).title, `${i.day}T17:00:00Z`, i.link, now)),
    ...rays.map((r) =>
      tile('short', r.hook || r.script, r.postAt, (r.results || []).find((x) => x.id === 'youtube' && x.ok)?.url, now)
    ),
  ]
  return all.filter((v) => v?.kind === kind).sort((a, b) => new Date(b.at) - new Date(a.at))
}
