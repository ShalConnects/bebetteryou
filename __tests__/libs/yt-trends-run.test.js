import { askJson } from '@/libs/ai'
import { saveIdea } from '@/libs/ideas/store'
import { runYtTrends } from '@/libs/yt-trends/run'

jest.mock('@/libs/ai', () => ({ askJson: jest.fn() }))
jest.mock('@/libs/logger', () => ({ logError: jest.fn() }))
jest.mock('@/libs/ideas/store', () => ({ readIdeas: jest.fn(async () => []), saveIdea: jest.fn() }))
jest.mock('@/libs/social/providers/youtube', () => ({
  youtubeGet: jest.fn(async (path) => ({
    search: { items: [{ id: { videoId: 'a' } }, { id: { videoId: 'b' } }] },
    videos: {
      items: ['a', 'b'].map((id) => ({ id, snippet: { title: id, channelId: id }, statistics: { viewCount: '5' }, contentDetails: { duration: 'PT30S' } })),
    },
    channels: { items: [] },
  })[path]),
}))

describe('yt trend run', () => {
  beforeEach(() => jest.clearAllMocks())

  it('saves only the chat the AI picked, retrying a bad reply once', async () => {
    askJson.mockRejectedValueOnce(new SyntaxError('bad')).mockResolvedValueOnce({ n: 2, chat: 'me: hi\nlesson: Go.' })
    expect(await runYtTrends()).toEqual({ ok: true, added: 1 })
    expect(saveIdea.mock.calls).toEqual([[{ text: 'me: hi\nlesson: Go.\nsource: https://youtu.be/b', tag: 'YT' }]])
  })

  it('saves nothing when no topic fits', async () => {
    askJson.mockResolvedValue({ n: 0 })
    expect(await runYtTrends()).toEqual({ ok: true, added: 0 })
    expect(saveIdea).not.toHaveBeenCalled()
  })
})
