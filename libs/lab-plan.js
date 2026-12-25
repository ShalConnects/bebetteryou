/** Every id progress can hold: each lesson, and `test:<level>` once that level's test is passed. */
export const labIds = (levels) => new Set(levels.flatMap((level) => [`test:${level.id}`, ...level.lessons.map((l) => l.id)]))

/** First lesson not learned yet, in path order: `{ level, lesson }`, or null when the whole path is done. */
export function nextLab(levels, done) {
  for (const level of levels) {
    const lesson = level.lessons.find((l) => !done.includes(l.id))
    if (lesson) return { level, lesson }
  }
  return null
}

/** The Telegram line: next lesson and the streak to keep. Empty once today's lesson is done or the path is finished. */
export function labReminder(levels, { done, streak, today }) {
  const next = today ? null : nextLab(levels, done)
  return next ? `🧠 Lab: "${next.lesson.title}" (${next.level.title}) is waiting${streak ? `, keep your ${streak}-day streak` : ''}` : ''
}
