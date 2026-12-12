import fables from '@/data/fables.json'
import { shortCaption, shortSlots } from '@/libs/fables/plan'
import { readFableTasks, saveFableTask } from '@/libs/fables/store'
import { readyNetworks } from '@/libs/social'
import { retryOnce } from '@/libs/social/retry'
import { VIDEO_POSTERS } from '@/libs/social/video-posters'

const SHORT_NETWORKS = ['instagram', 'facebook', 'threads', 'pinterest', 'tiktok', 'x', 'bluesky']
const LONG_NETWORKS = ['facebook', 'linkedin']
/** Shorts per run, oldest first, so ones already live on YouTube catch up without flooding a day. */
const SHORTS_PER_RUN = 2

/** Post one video to the connected networks it hasn't reached yet, and keep every network's result. */
async function postTo(key, task, networks, ready, payload) {
  const done = task.results.filter((r) => r.ok)
  const todo = networks.filter((id) => ready.has(id) && !done.some((r) => r.id === id))
  if (!todo.length) return null
  const fresh = await Promise.all(
    todo.map(async (id) => {
      try {
        const posted = await retryOnce(() => VIDEO_POSTERS[id](payload))
        return { id, ok: true, url: posted?.url || posted?.permalink || '' }
      } catch (err) {
        return { id, ok: false, error: err.message || 'Failed' }
      }
    })
  )
  await saveFableTask(key, { results: [...done, ...fresh] })
  return { key, results: fresh }
}

/**
 * YouTube first: a long fable goes to Facebook and LinkedIn once it's live and its link is saved (the
 * link only as the first comment); a fable Short goes to the short-video networks once its YouTube time
 * has passed. Captions never mention YouTube. Needs each file uploaded (`npm run fable-assets`).
 */
export async function crossPostFables(now = new Date()) {
  const tasks = await readFableTasks()
  const ready = new Set((await readyNetworks()).filter((n) => n.ready).map((n) => n.id))
  const fable = Object.fromEntries(fables.fables.map((f) => [f.n, f]))
  const out = []
  for (const f of fables.fables) {
    const t = tasks[`fable-${f.n}`]
    if (!t?.link || !t.videoUrl || new Date(f.liveAt) > now || f.liveAt < fables.crossPostFrom) continue
    const caption = `${f.title}\n\n${f.body}\n\n${f.hashtags}`
    out.push(
      await postTo(`fable-${f.n}`, t, LONG_NETWORKS, ready, {
        caption,
        videoUrl: t.videoUrl,
        comment: `▶ Watch it on YouTube: ${t.link}`,
      })
    )
  }
  let left = SHORTS_PER_RUN
  for (const s of shortSlots(fables)) {
    const t = tasks[`short-${s.n}`]
    if (!left || !t?.link || !t.videoUrl || new Date(s.publishAt) > now) continue
    const payload = {
      caption: shortCaption(s, fable[s.parent]),
      videoUrl: t.videoUrl,
      posterUrl: t.posterUrl,
      title: s.title,
      link: fables.site,
    }
    const posted = await postTo(`short-${s.n}`, t, SHORT_NETWORKS, ready, payload)
    if (posted) (out.push(posted), left--)
  }
  return out.filter(Boolean)
}
