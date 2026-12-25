import fables from '@/data/fables.json'
import whoWins from '@/data/whowins.json'
import { isLive, shortComment, shortSlots } from '@/libs/fables/plan'
import { readFableTasks, saveFableTask } from '@/libs/fables/store'
import { commentOnYouTube } from '@/libs/social/providers/youtube'

/**
 * Each live fable Short gets one comment linking its full story, and each live "Who Wins?" Short its
 * question. YouTube can't comment before a Short is public (a failure is retried the next day) and
 * can't pin: pin it in the app.
 */
export async function commentLiveShorts(now = new Date()) {
  const tasks = await readFableTasks()
  const fable = Object.fromEntries(fables.fables.map((f) => [f.n, f]))
  const due = [
    ...shortSlots(fables).map((s) => {
      const link = tasks[`fable-${s.parent}`]?.link
      return {
        key: `short-${s.n}`,
        at: [s.publishAt, fable[s.parent].liveAt].sort().pop(), // the link must work: wait for the full story
        link: tasks[`short-${s.n}`]?.link,
        text: link && shortComment(fable[s.parent], link, fables.site),
      }
    }),
    ...whoWins.episodes.map((e) => ({ key: `whowins-${e.n}`, at: e.liveAt, link: e.link, text: e.comment })),
  ]
  const commented = []
  for (const { key, at, link, text } of due) {
    if (!link || !text || tasks[key]?.done.comment || !isLive(at, now)) continue
    const res = await commentOnYouTube(link.split('/').pop(), text)
    if (!res.ok) continue
    await saveFableTask(key, { done: { comment: true } })
    commented.push(key)
  }
  return { commented }
}
