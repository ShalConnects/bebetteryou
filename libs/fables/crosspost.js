import fables from '@/data/fables.json'
import { LONG_NETWORKS, SHORT_NETWORKS, shortCaption, shortSlots } from '@/libs/fables/plan'
import { readFableTasks, saveFableTask } from '@/libs/fables/store'
import { readyNetworks } from '@/libs/social'
import { retryOnce } from '@/libs/social/retry'
import { VIDEO_POSTERS } from '@/libs/social/video-posters'

/** Shorts per run, oldest first, so ones already live on YouTube catch up without flooding a day. */
const SHORTS_PER_RUN = 2

// The cron is cut off at 300 s: start no new video after START_BY_MS and give each upload UPLOAD_MS, so the run ends first and nothing is lost.
const START_BY_MS = 120_000
const UPLOAD_MS = 150_000

function withTimeout(work, ms = UPLOAD_MS) {
  let timer
  const limit = new Promise((_, reject) => (timer = setTimeout(() => reject(new Error('Timed out')), ms)))
  return Promise.race([work, limit]).finally(() => clearTimeout(timer))
}

/** Post one video to the connected networks it hasn't reached yet. Each network's result is saved as soon as it finishes. */
async function postTo(key, task, networks, ready, payload) {
  const results = task.results.filter((r) => r.ok)
  const todo = networks.filter((id) => ready.has(id) && !results.some((r) => r.id === id))
  if (!todo.length) return null
  let saving = Promise.resolve() // one save at a time, so results never overwrite each other
  const fresh = await Promise.all(
    todo.map(async (id) => {
      let result
      try {
        const posted = await withTimeout(retryOnce(() => VIDEO_POSTERS[id](payload)))
        result = { id, ok: true, url: posted?.url || posted?.permalink || '' }
      } catch (err) {
        result = { id, ok: false, error: err.message || 'Failed' }
      }
      results.push(result)
      saving = saving.then(() => saveFableTask(key, { results: [...results] }))
      return result
    })
  )
  await saving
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
  const started = Date.now()
  const late = () => Date.now() - started > START_BY_MS
  for (const f of fables.fables) {
    const t = tasks[`fable-${f.n}`]
    if (late() || !t?.link || !t.videoUrl || new Date(f.liveAt) > now || f.liveAt < fables.crossPostFrom) continue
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
    if (!left || late() || !t?.link || !t.videoUrl || new Date(s.publishAt) > now) continue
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
