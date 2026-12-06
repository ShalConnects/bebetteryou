jest.mock('@/libs/integrations/store', () => ({
  getIntegration: jest.fn(async () => ({ accessToken: 'tok', refreshToken: 'ref', extras: { expiresAt: Date.now() + 3600e3 } })),
  saveIntegration: jest.fn(),
}))
jest.mock('@/libs/social/quote-short', () => ({ encodeQuoteShort: jest.fn(async () => ({ video: Buffer.from('mp4data') })) }))
jest.mock('@/libs/quotes-store', () => ({ readQuotes: jest.fn(async () => []) }))
import { postTiktok } from '@/libs/social/providers/tiktok'

AbortSignal.timeout ??= () => undefined

const ok = (data) => ({ ok: true, json: async () => ({ data, error: { code: 'ok' } }) })

test('direct-posts a card video: most public level, upload in one chunk', async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValueOnce(ok({ privacy_level_options: ['SELF_ONLY', 'PUBLIC_TO_EVERYONE'], creator_username: 'bby', duet_disabled: true }))
    .mockResolvedValueOnce(ok({ upload_url: 'https://up.example/u' }))
    .mockResolvedValueOnce({ ok: true })
  const out = await postTiktok({ caption: 'Hi', imageBuffer: Buffer.from('x'), quote: { slug: 'q' } })
  const init = JSON.parse(fetch.mock.calls[1][1].body)
  expect(init.post_info).toMatchObject({ title: 'Hi', privacy_level: 'PUBLIC_TO_EVERYONE', disable_duet: true, disable_comment: false })
  expect(init.source_info).toMatchObject({ source: 'FILE_UPLOAD', video_size: 7, total_chunk_count: 1 })
  expect(fetch.mock.calls[2][1].headers['Content-Range']).toBe('bytes 0-6/7')
  expect(out).toEqual({ url: 'https://www.tiktok.com/@bby', privacy: 'PUBLIC_TO_EVERYONE' })
})

test('manual choices win: privacy and switched-off comments', async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValueOnce(ok({ privacy_level_options: ['SELF_ONLY'] }))
    .mockResolvedValueOnce(ok({ upload_url: 'u' }))
    .mockResolvedValueOnce({ ok: true })
  await postTiktok({ caption: 'Hi', video: Buffer.from('v'), options: { privacy: 'SELF_ONLY', comment: false } })
  expect(JSON.parse(fetch.mock.calls[1][1].body).post_info).toMatchObject({ privacy_level: 'SELF_ONLY', disable_comment: true })
})
