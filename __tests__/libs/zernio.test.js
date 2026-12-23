import { cancelTiktok, postTiktokVideo, scheduleTiktok } from '@/libs/social/providers/zernio'

const reply = (status, body) => Promise.resolve({ ok: status < 400, status, json: async () => body })

describe('zernio TikTok', () => {
  beforeEach(() => {
    AbortSignal.timeout ||= () => undefined // missing in the test browser environment
    process.env.ZERNIO_API_KEY = 'k'
    delete process.env.ZERNIO_TIKTOK_ACCOUNT_ID
    global.fetch = jest.fn()
  })

  it('finds the TikTok account and schedules the video for the time given', async () => {
    fetch
      .mockReturnValueOnce(reply(200, { accounts: [{ _id: 'a1', platform: 'instagram' }, { _id: 'a2', platform: 'tiktok', isActive: true }] }))
      .mockReturnValueOnce(reply(201, { post: { _id: 'p9' } }))
    const id = await scheduleTiktok({ videoUrl: 'https://x/v.mp4', caption: 'Hi #a', at: '2027-01-01T12:00:00+06:00' })
    expect(id).toBe('p9')
    const [url, init] = fetch.mock.calls[1]
    expect(url).toBe('https://zernio.com/api/v1/posts')
    expect(init.headers.Authorization).toBe('Bearer k')
    const body = JSON.parse(init.body)
    expect(body).toMatchObject({
      content: 'Hi #a',
      mediaItems: [{ type: 'video', url: 'https://x/v.mp4' }],
      platforms: [{ platform: 'tiktok', accountId: 'a2' }],
      scheduledFor: '2027-01-01T06:00:00.000Z',
    })
    expect(body.tiktokSettings).toMatchObject({ privacy_level: 'PUBLIC_TO_EVERYONE', content_preview_confirmed: true, express_consent_given: true })
  })

  it('says so when no TikTok account is connected', async () => {
    fetch.mockReturnValueOnce(reply(200, { accounts: [] }))
    await expect(scheduleTiktok({ videoUrl: 'https://x/v.mp4', caption: 'c', at: '2027-01-01T00:00:00Z' })).rejects.toThrow('no connected TikTok account')
  })

  it('counts a post Zernio no longer has as cancelled, but not other errors', async () => {
    fetch.mockReturnValueOnce(reply(404, {}))
    await expect(cancelTiktok('gone')).resolves.toBeUndefined()
    fetch.mockReturnValueOnce(reply(500, { error: 'boom' }))
    await expect(cancelTiktok('p1')).rejects.toThrow('boom')
  })

  it('posts a daily video at once and refuses a link TikTok could not fetch', async () => {
    process.env.ZERNIO_TIKTOK_ACCOUNT_ID = 'a2'
    fetch.mockReturnValueOnce(reply(201, { post: { _id: 'p3' } }))
    expect(await postTiktokVideo({ caption: 'c', videoUrl: 'https://x/v.mp4' })).toEqual({ url: null, postId: 'p3' })
    const body = JSON.parse(fetch.mock.calls[0][1].body)
    expect(body.publishNow).toBe(true)
    expect(body.scheduledFor).toBeUndefined()
    await expect(postTiktokVideo({ caption: 'c', videoUrl: '/tiktok/a.mp4' })).rejects.toThrow('public https')
  })
})
