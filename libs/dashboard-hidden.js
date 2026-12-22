import { adminDay } from '@/libs/dashboard-ops'
import { readFableTasks, saveFableTask } from '@/libs/fables/store'

// Kept in the fable task store as `hide:<row text>` with today's day; a row whose text changes (a new count) shows again.
const PREFIX = 'hide:'

/** Hide a Today row until tomorrow (Bangladesh time). */
export const hideToday = (text, now = Date.now()) => saveFableTask(PREFIX + text, { done: { day: adminDay(now) } })

/** Texts of the Today rows crossed out today. */
export async function hiddenToday(now = Date.now()) {
  const today = adminDay(now)
  return Object.entries(await readFableTasks())
    .filter(([key, task]) => key.startsWith(PREFIX) && task.done.day === today)
    .map(([key]) => key.slice(PREFIX.length))
}
