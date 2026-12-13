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

export const RESEARCH_URL = 'https://studio.youtube.com/channel/UCWxk5w7rhhtb3E1UlJQ6AOg/analytics/hub_research'

/** Monday and Thursday (Bangladesh): the trend check, done by hand, ideas saved on the Ideas board. */
export const researchAlerts = (now = new Date()) =>
  [1, 4].includes(new Date(now.getTime() + 6 * 3_600_000).getUTCDay())
    ? [
        {
          variant: 'warn',
          label: 'Trends',
          text: 'Check YouTube trends and save 5 ideas',
          href: '/dashboard/quotes?section=yt',
        },
      ]
    : []
