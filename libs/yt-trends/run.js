import { aiModels } from '@/config/ai'
import { ytTrends } from '@/config/yt-trends'
import { askJson } from '@/libs/ai'
import { readIdeas, saveIdea } from '@/libs/ideas/store'
import { logError } from '@/libs/logger'
import { youtubeGet } from '@/libs/social/providers/youtube'
import { ideaText, rankShorts } from './plan'

/** This week's popular Shorts in the niche (official YouTube Data API), best for their channel size. */
async function findShorts(known) {
  const search = await youtubeGet('search', {
    part: 'snippet',
    q: ytTrends.query,
    type: 'video',
    videoDuration: 'short',
    order: 'viewCount',
    relevanceLanguage: 'en',
    publishedAfter: new Date(Date.now() - ytTrends.days * 864e5).toISOString(),
    maxResults: '50',
  })
  const ids = search.items.map((i) => i.id.videoId).join(',')
  if (!ids) return []
  const { items: videos } = await youtubeGet('videos', { part: 'snippet,statistics,contentDetails', id: ids })
  const { items: channels } = await youtubeGet('channels', {
    part: 'statistics',
    id: [...new Set(videos.map((v) => v.snippet.channelId))].join(','),
  })
  const subscribers = Object.fromEntries(channels.map((c) => [c.id, Number(c.statistics.subscriberCount || 0)]))
  return rankShorts(videos, subscribers, { ...ytTrends, skip: (v) => known.includes(v.id) })
}

async function writeChats(videos) {
  try {
    const prompt = videos.map((v, i) => `${i + 1}. ${v.title}`).join('\n')
    const { chats = [] } = await askJson({ models: aiModels, system: ytTrends.system, prompt, maxTokens: 3000 })
    return Object.fromEntries(chats.map((c) => [c.n, c.chat]))
  } catch (error) {
    logError('YT trend chats failed', error)
    return {}
  }
}

/** Find new topics, write a chat for each and put them on the Ideas board (tag YT). */
export async function runYtTrends() {
  const known = (await readIdeas()).map((i) => i.text).join('\n')
  const videos = await findShorts(known)
  const chats = videos.length ? await writeChats(videos) : {}
  for (const [i, video] of videos.entries()) await saveIdea({ text: ideaText(video, chats[i + 1]), tag: ytTrends.tag })
  return { ok: true, added: videos.length }
}
