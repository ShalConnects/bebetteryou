/** YT trend: pure rules (no '@/' imports, so tests and scripts can use them). */
import { ytTrends } from '../../config/yt-trends.js'

export const RESEARCH_URL = 'https://studio.youtube.com/channel/UCWxk5w7rhhtb3E1UlJQ6AOg/analytics/hub_research'

export const researchAlerts = () => ytTrends.daily ? [
  { variant: 'warn', label: 'Trends', text: 'Pick a YT trend chat (new ones arrive at 8 pm)', href: '/dashboard/quotes?section=yt' },
] : []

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

/** The text stored for one idea: the AI's chat and where its topic came from, or '' if the chat is unusable. */
export function ideaText(video, chat = '') {
  const clean = String(chat).replace(/[\p{Extended_Pictographic}\uFE0F]/gu, '').trim()
  const usable = /^lesson:/im.test(clean) && /^me:/im.test(clean)
  return usable ? `${clean}\nsource: https://youtu.be/${video.id}` : ''
}

/** An idea's chat can be turned into a video (older, topic-only ideas can't). */
export const hasChat = (text) => /^lesson:/im.test(text)

const setting = (text, name) => text.match(new RegExp(`^${name}:[ \\t]*(.+)$`, 'im'))?.[1].trim() || ''
const sentence = (s) => s.trim().replace(/^./, (c) => c.toUpperCase()).replace(/([^.?!])$/, '$1.')

/** What a chat needs to become a Short: one Terminal command and the upload texts, in the style of its series. */
export function uploadKit(text) {
  const key = setting(text, 'series').toLowerCase()
  const named = key !== 'default' && Object.hasOwn(ytTrends.series, key)
  const series = ytTrends.series[named ? key : 'default']
  const title = setting(text, 'title') || series.name
  const name = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'short'
  const ask = setting(text, 'ask').replace(/^./, (c) => c.toUpperCase()).replace(/[.?!]*$/, '?')
  const lesson = setting(text, 'lesson').split('/').filter(Boolean).map(sentence).join(' ')
  // The space after "!" stops the Mac's shell treating it as a history command.
  const chat = text.replace(/!(?=\S)/g, '! ')
  return {
    title,
    series: named ? series.name : '',
    command: `cd ~/Projects/BeBetterYou && cat > fables/chats/${name}.txt <<'END_OF_CHAT'\n${chat}\nEND_OF_CHAT\nsh fables/_pipeline/chat.sh ${name}`,
    file: `fables/chats/${name}/${name}.mp4`,
    subtitles: `${name}.srt`,
    thumbnail: `${name} thumbnail.png`,
    fields: [
      ['Title', `${title} ${series.emoji} ${title === series.name ? '' : `${series.name} `}#shorts`],
      ['Description', [lesson, ask, series.about, series.tags].filter(Boolean).join(' ')],
      ['Pin comment', `${ask} ${series.comment}`],
    ],
  }
}

/** "Late Night Grind · Title", or "YT chat · Title" for an older chat without a series. */
export function chatName(text) {
  const { series, title } = uploadKit(text)
  return `${series || 'YT chat'} · ${title}`
}

/** The first day ("YYYY-MM-DD") from `from` on that has no chat yet. */
export function nextFreeDay(taken, from) {
  let day = from
  while (taken.includes(day)) day = new Date(Date.parse(`${day}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
  return day
}

/** Takes a chat off the calendar again (it stays in the list). */
export const UNPLAN = { day: '', done: false, scheduled: false }

/** A planned chat's post time (11 pm Bangladesh) has passed. */
export const chatDue = (day, now = new Date()) => new Date(`${day}T23:00:00+06:00`) <= now

/** Today-page items: planned chats whose time has passed and whose comment isn't pinned yet. */
/** The ideas that are YT trend chats (as opposed to plain notes). */
export const ytChatIdeas = (ideas) => ideas.filter((i) => i.tag === ytTrends.tag && hasChat(i.text))

export const chatAlerts = (ideas, now = new Date()) =>
  ideas
    .filter((i) => i.day && !i.pinned && chatDue(i.day, now))
    .map((i) => ({
      variant: 'warn',
      label: 'Chat',
      text: `${uploadKit(i.text).title}: post and pin the comment`,
      href: '/dashboard/quotes?section=yt',
    }))
