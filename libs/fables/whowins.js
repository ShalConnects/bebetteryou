/** "Who Wins?" Shorts (data/whowins.json): each one needs a comment once live, then a pin in the app. */
import { isLive } from './plan.js'

export const whoWinsStatus = (ep, task, now = new Date()) =>
  !isLive(ep.liveAt, now)
    ? ['muted', 'Scheduled']
    : !task?.done?.comment
      ? ['warn', 'Live · comment due']
      : !task.done.pin
        ? ['warn', 'Live · pin it']
        : ['default', 'Done']

/** Today-page items: live episodes not commented and pinned yet. */
export const whoWinsAlerts = (data, tasks, now = new Date()) =>
  data.episodes
    .map((e) => [e, whoWinsStatus(e, tasks[`whowins-${e.n}`], now)])
    .filter(([, [variant]]) => variant === 'warn')
    .map(([e, [variant, status]]) => ({
      variant,
      label: 'Wins',
      text: `Discipline vs ${e.name}: ${status}`,
      href: '/dashboard/quotes?section=schedules',
    }))
