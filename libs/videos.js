import fables from '@/data/fables.json'
import whoWins from '@/data/whowins.json'
import { isLive, shortSlots } from '@/libs/fables/plan'
import { readFableTasks } from '@/libs/fables/store'
import { postedRays } from '@/libs/ray/store'

export const videoPageSize = 15

const videoId = (link = '') => link.match(/(?:v=|youtu\.be\/|shorts\/)([\w-]{11})/)?.[1]

/** One tile, or null while it has no YouTube link yet or isn't live. `kind` is 'video' (16:9) or 'short' (9:16). */
function tile(kind, title, at, link, now) {
  const id = videoId(link)
  return id && isLive(at, now) ? { kind, title, at, href: link, thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` } : null
}

/** Every live video and Short on YouTube, newest first: fables and trend stories, their Shorts, Who Wins and Ray. */
export async function listVideos(kind, now = new Date()) {
  const [tasks, rays] = await Promise.all([readFableTasks(), postedRays()])
  const byN = Object.fromEntries(fables.fables.map((f) => [f.n, f]))
  const all = [
    ...fables.fables.map((f) => tile('video', f.name, f.liveAt, tasks[`fable-${f.n}`]?.link, now)),
    ...shortSlots(fables).map((s) => tile('short', s.title, s.publishAt, tasks[`short-${s.n}`]?.link, now)),
    ...whoWins.episodes.map((e) => tile('short', `Who Wins? ${e.name}`, e.liveAt, tasks[`whowins-${e.n}`]?.link || e.link, now)),
    ...rays.map((r) =>
      tile('short', r.hook || r.script, r.postAt, (r.results || []).find((x) => x.id === 'youtube' && x.ok)?.url, now)
    ),
  ]
  return all.filter((v) => v?.kind === kind).sort((a, b) => new Date(b.at) - new Date(a.at))
}
