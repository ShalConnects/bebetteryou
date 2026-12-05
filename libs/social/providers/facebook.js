import { resolveFacebookKeys } from '@/libs/integrations/credentials'

const json = (body) => ({ headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

/**
 * Facebook Page photo (imageUrl), video (videoUrl) or — with `ns` (personal credential set) — text or an
 * uploaded image (imageBuffer), via Graph API. URLs must be public. `comment` is added as the first comment, best effort.
 */
export async function postFacebook({ imageUrl, videoUrl, imageBuffer, caption, ns, comment }) {
  const url = videoUrl || imageUrl
  if (!ns && (!url || /localhost|127\.0\.0\.1/i.test(url))) {
    throw new Error('Facebook needs a public media URL (set SITE_URL to your live domain)')
  }

  const { token, pageId } = await resolveFacebookKeys(ns)
  if (!token || !pageId) throw new Error('Facebook not configured')

  let path = 'feed'
  let init = json({ message: caption, access_token: token })
  if (imageBuffer?.length) {
    const form = new FormData()
    form.set('caption', caption)
    form.set('access_token', token)
    form.set('source', new Blob([imageBuffer], { type: 'image/jpeg' }), 'post.jpg')
    path = 'photos'
    init = { body: form }
  } else if (url) {
    path = videoUrl ? 'videos' : 'photos'
    init = json(videoUrl ? { file_url: videoUrl, description: caption, access_token: token } : { url, caption, access_token: token })
  }

  const res = await fetch(`https://graph.facebook.com/v21.0/${pageId}/${path}`, { method: 'POST', ...init })
  const data = await res.json()
  if (!res.ok || !data.id) {
    throw new Error(data.error?.message || 'Facebook post failed')
  }
  const postId = data.post_id || data.id
  let commentError = ''
  if (comment) {
    const c = await fetch(`https://graph.facebook.com/v21.0/${postId}/comments`, { method: 'POST', ...json({ message: comment, access_token: token }) })
    if (!c.ok) commentError = (await c.json().catch(() => ({}))).error?.message || 'Comment failed'
  }
  return { ...data, url: `https://www.facebook.com/${postId}`, commentError }
}
