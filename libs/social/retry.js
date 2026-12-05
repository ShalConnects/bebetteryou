import { transientError } from '@/config/social-fixes'

const pause = process.env.NODE_ENV === 'test' ? 0 : 20000

/** Run a post; if it fails with a temporary network error, wait 20 seconds and try once more. */
export async function retryOnce(post) {
  try {
    return await post()
  } catch (err) {
    if (!transientError.test(err?.message || '')) throw err
    await new Promise((r) => setTimeout(r, pause))
    return post()
  }
}
