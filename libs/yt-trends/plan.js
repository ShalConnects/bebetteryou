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

const setting = (text, name) => text.match(new RegExp(`^${name}:[ \\t]*(.+)$`, 'im'))?.[1].trim() || ''
const sentence = (s) => s.trim().replace(/^./, (c) => c.toUpperCase()).replace(/([^.?!])$/, '$1.')

/** What a chat needs to become a Short: one Terminal command and the upload texts. */
export function uploadKit(text) {
  const title = setting(text, 'title') || 'Me vs My Brain'
  const name = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'short'
  const ask = setting(text, 'ask').replace(/^./, (c) => c.toUpperCase()).replace(/[.?!]*$/, '?')
  const lesson = setting(text, 'lesson').split('/').filter(Boolean).map(sentence).join(' ')
  // The space after "!" stops the Mac's shell treating it as a history command.
  const chat = text.replace(/!(?=\S)/g, '! ')
  return {
    title,
    command: `cd ~/Projects/BeBetterYou && cat > fables/chats/${name}.txt <<'END_OF_CHAT'\n${chat}\nEND_OF_CHAT\nsh fables/_pipeline/chat.sh ${name}`,
    file: `fables/chats/${name}/${name}.mp4`,
    subtitles: `${name}.srt`,
    thumbnail: `${name} thumbnail.png`,
    fields: [
      ['Title', `${title} 😅 ${title === 'Me vs My Brain' ? '' : 'Me vs My Brain '}#shorts`],
      ['Description', `${lesson} ${ask} #motivation #selfimprovement`],
      ['Pin comment', `${ask} Tell me yours 👇`],
    ],
  }
}

/** The first day ("YYYY-MM-DD") from `from` on that has no chat yet. */
export function nextFreeDay(taken, from) {
  let day = from
  while (taken.includes(day)) day = new Date(Date.parse(`${day}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
  return day
}

/** A planned chat's post time (11 pm Bangladesh) has passed. */
export const chatDue = (day, now = new Date()) => new Date(`${day}T23:00:00+06:00`) <= now

/** Today-page items: planned chats whose time has passed and whose comment isn't pinned yet. */
export const chatAlerts = (ideas, now = new Date()) =>
  ideas
    .filter((i) => i.day && !i.pinned && chatDue(i.day, now))
    .map((i) => ({
      variant: 'warn',
      label: 'Chat',
      text: `${uploadKit(i.text).title}: post and pin the comment`,
      href: '/dashboard/quotes?section=yt',
    }))
