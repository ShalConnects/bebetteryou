/** YT trend: pure rules (no '@/' imports, so tests and scripts can use them). */

export const RESEARCH_URL = 'https://studio.youtube.com/channel/UCWxk5w7rhhtb3E1UlJQ6AOg/analytics/hub_research'

/** Monday and Thursday in Bangladesh. */
export const isResearchDay = (now = new Date()) => [1, 4].includes(new Date(now.getTime() + 6 * 3_600_000).getUTCDay())

export const researchAlerts = (now = new Date()) =>
  isResearchDay(now)
    ? [{ variant: 'warn', label: 'Trends', text: 'Pick a YT trend chat (new ones arrive at 8 pm)', href: '/dashboard/quotes?section=yt' }]
    : []

/** ISO 8601 duration ("PT2M5S") in seconds. */
export function seconds(iso = '') {
  const [, h = 0, m = 0, s = 0] = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/) || []
  return Number(h) * 3600 + Number(m) * 60 + Number(s)
}

/**
 * Best Shorts first, scored by views per subscriber (channels under 1,000 count as 1,000),
 * one per channel, skipping `skip(video)`.
 */
export function rankShorts(videos, subscribers, { count, maxSeconds, skip = () => false }) {
  const seen = new Set()
  return videos
    .filter((v) => seconds(v.contentDetails?.duration) <= maxSeconds && !skip(v))
    .map((v) => ({
      id: v.id,
      title: v.snippet.title,
      channel: v.snippet.channelId,
      score: Number(v.statistics?.viewCount || 0) / Math.max(subscribers[v.snippet.channelId] || 0, 1000),
    }))
    .sort((a, b) => b.score - a.score)
    .filter((v) => !seen.has(v.channel) && seen.add(v.channel))
    .slice(0, count)
}

/** The text stored for one idea: the AI's chat (if usable) or just the topic, then where it came from. */
export function ideaText(video, chat = '') {
  const clean = String(chat).replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').trim()
  const usable = /^lesson:/im.test(clean) && /^me:/im.test(clean)
  return `${usable ? clean : `topic: ${video.title}`}\nsource: https://youtu.be/${video.id}`
}

/** An idea's chat can be turned into a video (a bare topic can't). */
export const hasChat = (text) => /^lesson:/im.test(text)
