import fables from '@/data/fables.json'
import { shortComment, shortSlots } from '@/libs/fables/plan'
import { readFableTasks, saveFableTask } from '@/libs/fables/store'
import { commentOnYouTube } from '@/libs/social/providers/youtube'

/**
 * Each live fable Short gets one comment linking its full story. YouTube can't comment before a
 * Short is public (a scheduled one fails and is retried the next day) and can't pin: pin it in the app.
 */
export async function commentLiveShorts(now = new Date()) {
  const tasks = await readFableTasks()
  const fable = Object.fromEntries(fables.fables.map((f) => [f.n, f]))
  const commented = []
  for (const s of shortSlots(fables)) {
    const short = tasks[`short-${s.n}`]
    const link = tasks[`fable-${s.parent}`]?.link
    if (!short?.link || short.done.comment || !link || new Date(s.publishAt) > now) continue
    const res = await commentOnYouTube(short.link.split('/').pop(), shortComment(fable[s.parent], link, fables.site))
    if (!res.ok) continue
    await saveFableTask(`short-${s.n}`, { done: { comment: true } })
    commented.push(s.n)
  }
  return { commented }
}
