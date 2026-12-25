import { logError } from '@/libs/logger'
import { getIntegration, markIntegrationError, markIntegrationOk } from '@/libs/integrations/store'
import { youtubeGet } from '@/libs/social/providers/youtube-api'
import { videoId } from '@/libs/videos'
import { withYoutube } from './plan'

const NS = 'shal-'

/** The videos with what YouTube says about them right now; as saved when YouTube is not connected or does not answer. */
export async function checkYoutube(videos) {
  const ids = videos.map((v) => videoId(v.link)).filter(Boolean).slice(0, 50) // YouTube's limit for one request
  const account = ids.length ? await getIntegration(`${NS}youtube`) : null
  if (!account?.refreshToken) return videos
  try {
    const { items = [] } = await youtubeGet('videos', { part: 'status', id: ids.join(',') }, NS)
    if (account.lastError) await markIntegrationOk(`${NS}youtube`)
    const status = Object.fromEntries(items.map((i) => [i.id, i.status]))
    return videos.map((v) => (ids.includes(videoId(v.link)) ? withYoutube(v, status[videoId(v.link)]) : v))
  } catch (error) {
    logError('ShalConnects YouTube check failed', error)
    await markIntegrationError(`${NS}youtube`, error.message)
    return videos
  }
}
