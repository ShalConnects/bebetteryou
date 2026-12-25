/**
 * @jest-environment node
 */
const mockDocs = {}
const mockPost = { linkedin: jest.fn(), x: jest.fn(), facebook: jest.fn() }
const keep = (id) => mockDocs[id]

jest.mock('@/libs/mongo', () => ({ connectDB: async () => {} }))
jest.mock('@/libs/integrations/store', () => ({
  getIntegration: async () => ({ accessToken: 't', extras: { memberId: 'm', apiKey: 'k', apiSecret: 's', accessSecret: 'a', pageId: 'p' } }),
  markIntegrationOk: async () => {},
  saveIntegration: async () => {},
}))
jest.mock('@/libs/social/providers/linkedin', () => ({ postLinkedIn: (...a) => mockPost.linkedin(...a) }))
jest.mock('@/libs/social/providers/facebook', () => ({ postFacebook: (...a) => mockPost.facebook(...a) }))
jest.mock('@/libs/social/providers/x', () => ({ postX: (...a) => mockPost.x(...a) }))
global.fetch = async () => ({ arrayBuffer: async () => Buffer.from('mp4') })
jest.mock('@/models/ShalSocialPost', () => ({
  __esModule: true,
  default: {
    create: async (d) => (mockDocs.p1 = { _id: 'p1', status: 'pending', results: {}, createdAt: new Date(), ...d }),
    findOneAndUpdate: ({ _id, status }, { $set }) => ({
      lean: async () => {
        const d = keep(_id)
        if (!d || !status.$in.includes(d.status)) return null
        return Object.assign(d, $set)
      },
    }),
    updateOne: async ({ _id }, { $set }) => {
      for (const [k, v] of Object.entries($set)) keep(_id).results[k.replace('results.', '')] = v
    },
    findOne: ({ _id, status }) => ({ lean: async () => ([status.$in || status].flat().includes(keep(_id)?.status) ? { ...keep(_id) } : null) }),
    deleteOne: async () => ({ deletedCount: 1 }),
    findByIdAndUpdate: (id, { $set }) => ({ lean: async () => Object.assign(keep(id), $set) }),
  },
}))

import { createPost, markPosted, quickPost, retryPost } from '@/libs/shal-social/run'

const posts = { linkedin: { text: 'hello', comment: 'c' }, x: { text: 'one\n---\ntwo' } }
describe('personal posts', () => {
  beforeEach(() => {
    Object.values(mockPost).forEach((f) => f.mockReset())
    mockPost.linkedin.mockResolvedValue({ url: 'https://li/1' })
    mockPost.x.mockResolvedValueOnce({ data: { id: '100' } }).mockResolvedValueOnce({ data: { id: '101' } })
  })

  it('chains an X thread with replyTo and posts the image only on the first tweet', async () => {
    const out = await createPost({ text: 'hello', posts, image: 'data:image/jpeg;base64,AAAA' })
    expect(out.status).toBe('done')
    expect(mockPost.x.mock.calls.map(([a]) => [a.caption, a.replyTo, Boolean(a.imageBuffer)])).toEqual([
      ['one', undefined, true],
      ['two', '100', false],
    ])
    expect(out.results.x.url).toBe('https://x.com/i/web/status/100')
  })

  it('posts a video natively: on the first tweet, to LinkedIn and by URL to Facebook', async () => {
    mockPost.facebook.mockResolvedValue({ url: 'https://fb/1' })
    const videoUrl = 'https://example.com/clip.mp4'
    const out = await createPost({ text: 'hello', posts: { ...posts, facebook: { text: 'hi' } }, videoUrl })
    expect(out.status).toBe('done')
    expect(mockPost.x.mock.calls.map(([a]) => Boolean(a.video))).toEqual([true, false])
    expect(mockPost.linkedin.mock.calls[0][0].video).toEqual(Buffer.from('mp4'))
    expect(mockPost.facebook.mock.calls[0][0].videoUrl).toBe(videoUrl)
    await expect(createPost({ text: 'hi', posts, videoUrl: 'http://x/a.mov' })).rejects.toThrow(/mp4/)
  })

  it('keeps the video when a scheduled post is moved to another day', async () => {
    const videoUrl = 'https://x/a.mp4'
    const { id } = await createPost({ text: 'hello', posts, videoUrl, runAt: '2099-01-01T14:00:00Z' })
    await createPost({ text: 'hello', posts, runAt: '2099-01-02T14:00:00Z', draftId: id })
    expect(mockDocs.p1).toMatchObject({ videoUrl, runAt: new Date('2099-01-02T14:00:00Z') })
  })

  it('retries only the networks that failed', async () => {
    mockPost.x.mockReset().mockRejectedValueOnce(new Error('X is down'))
    const first = await createPost({ text: 'hello', posts })
    expect(first.status).toBe('failed')
    expect(first.results.x.error).toBe('X is down')

    mockPost.x.mockReset().mockResolvedValueOnce({ data: { id: '1' } }).mockResolvedValueOnce({ data: { id: '2' } })
    const again = await retryPost('p1')
    expect(again.status).toBe('done')
    expect(mockPost.linkedin).toHaveBeenCalledTimes(1)
  })

  it('refuses an empty post and a past date', async () => {
    await expect(createPost({ text: '  ', posts })).rejects.toThrow(/Write something/)
    await expect(createPost({ text: 'hi', posts, runAt: '2020-01-01T14:00:00Z' })).rejects.toThrow(/future/)
  })

  it('quick-post builds every network version and schedules for the 8 pm run', async () => {
    const out = await quickPost({ text: 'New update https://example.com #ScreenTime', date: '2099-01-02' })
    const doc = mockDocs.p1
    expect(out.status).toBe('pending')
    expect(new Date(doc.runAt).toISOString()).toBe('2099-01-02T14:00:00.000Z')
    expect(Object.keys(doc.posts)).toEqual(['linkedin', 'x', 'facebook'])
    expect(doc.posts.linkedin.comment).toBe('https://example.com')
    expect(mockPost.linkedin).not.toHaveBeenCalled()
  })

  it('marks a failed network as posted by hand, keeping the record and the working ones', async () => {
    mockDocs.f1 = { _id: 'f1', text: 't', posts: {}, status: 'failed', results: { linkedin: { ok: true, url: 'https://li/1' }, x: { ok: false, error: 'too long' } } }
    const out = await markPosted('f1', 'https://x.com/i/web/status/9')
    expect(out.status).toBe('done')
    expect(out.results.linkedin.url).toBe('https://li/1')
    expect(out.results.x).toMatchObject({ ok: true, url: 'https://x.com/i/web/status/9', manual: true })
    await expect(markPosted('f1')).rejects.toThrow('Only a failed post')
  })
})
