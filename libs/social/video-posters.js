import { postBluesky } from '@/libs/social/providers/bluesky'
import { postFacebook } from '@/libs/social/providers/facebook'
import { postInstagramReel } from '@/libs/social/providers/instagram'
import { postLinkedIn } from '@/libs/social/providers/linkedin'
import { postPinterest } from '@/libs/social/providers/pinterest'
import { postThreads } from '@/libs/social/providers/threads'
import { postTiktok } from '@/libs/social/providers/tiktok'
import { postTiktokVideo, zernioReady } from '@/libs/social/providers/zernio'
import { postX } from '@/libs/social/providers/x'
import { postYouTube } from '@/libs/social/providers/youtube'

export const fetchBuffer = async (url) => Buffer.from(await (await fetch(url)).arrayBuffer())

/**
 * One poster per network for a public MP4 (Ray videos, fable videos): each gets `{ caption, videoUrl,
 * posterUrl }` plus optional `quote`, `title`, `link` (Pinterest), `comment` (first comment on Facebook / LinkedIn).
 */
export const VIDEO_POSTERS = {
  youtube: async ({ quote, caption, videoUrl, posterUrl }) =>
    postYouTube({ quote, caption, video: await fetchBuffer(videoUrl), poster: await fetchBuffer(posterUrl), synthetic: true }),
  instagram: ({ caption, videoUrl }) => postInstagramReel({ videoUrl, caption }),
  facebook: ({ caption, videoUrl, comment }) => postFacebook({ videoUrl, caption, comment }),
  threads: ({ caption, videoUrl }) => postThreads({ videoUrl, caption }),
  linkedin: async ({ caption, videoUrl, comment }) => postLinkedIn({ caption, video: await fetchBuffer(videoUrl), comment }),
  tiktok: async ({ caption, videoUrl }) =>
    zernioReady() ? postTiktokVideo({ caption, videoUrl }) : postTiktok({ caption, video: await fetchBuffer(videoUrl), aigc: true }),
  pinterest: async ({ quote, caption, videoUrl, posterUrl, title, link }) =>
    postPinterest({ quote, caption, title, link, video: await fetchBuffer(videoUrl), coverUrl: posterUrl }),
  x: async ({ caption, videoUrl }) => postX({ caption, video: await fetchBuffer(videoUrl) }),
  bluesky: async ({ caption, videoUrl }) =>
    postBluesky({ caption, video: await fetchBuffer(videoUrl), aspectRatio: { width: 9, height: 16 } }),
}
