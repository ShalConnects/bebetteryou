import { listVideos, videosHref, videosTitle } from '@/libs/videos'

jest.mock('@/libs/fables/store', () => ({
  readFableTasks: async () => ({
    'fable-2': { link: 'https://youtu.be/aaaaaaaaaaa' },
    'fable-3': { link: '' },
    'short-1': { link: 'https://youtube.com/shorts/bbbbbbbbbbb' },
    'whowins-1': { link: 'https://youtube.com/shorts/ccccccccccc' },
  }),
}))
jest.mock('@/libs/ideas/store', () => ({
  readIdeas: async () => [
    { tag: 'YT', day: '2026-12-23', link: 'https://youtube.com/shorts/eeeeeeeeeee', text: 'title: Level Up Your Life\nlesson: go\nask: you' },
    { tag: 'YT', day: '2026-12-24', link: '', text: 'title: No link yet\nlesson: go\nask: you' },
  ],
}))
jest.mock('@/libs/ray/store', () => ({
  postedRays: async () => [
    {
      hook: 'Ray hook',
      postAt: '2026-12-10T20:00:00Z',
      results: [{ id: 'youtube', ok: true, url: 'https://youtube.com/shorts/ddddddddddd' }],
    },
  ],
}))

describe('listVideos', () => {
  const now = new Date('2030-01-01T00:00:00Z')

  it('lists long videos that have a YouTube link, newest first', async () => {
    const videos = await listVideos('video', now)
    expect(videos.length).toBeGreaterThan(0)
    expect(videos.every((v) => v.kind === 'video' && v.href && v.thumb.includes('i.ytimg.com'))).toBe(true)
    expect(videos.map((v) => v.at)).toEqual([...videos.map((v) => v.at)].sort().reverse())
  })

  it('lists Shorts from fables, Who Wins and Ray, and skips ones with no link', async () => {
    const shorts = await listVideos('short', now)
    const links = shorts.map((v) => v.href)
    expect(links).toEqual(
      expect.arrayContaining([
        'https://youtube.com/shorts/bbbbbbbbbbb',
        'https://youtube.com/shorts/ccccccccccc',
        'https://youtube.com/shorts/ddddddddddd',
        'https://youtube.com/shorts/eeeeeeeeeee',
      ])
    )
    expect(shorts.map((v) => v.title)).not.toContain('No link yet')
    expect(shorts.every((v) => v.kind === 'short')).toBe(true)
  })

  it('hides a video until it is live', async () => {
    expect(await listVideos('video', new Date('2020-01-01T00:00:00Z'))).toEqual([])
  })
})

describe('videos urls', () => {
  it('keeps defaults out of the address', () => {
    expect(videosHref()).toBe('/videos')
    expect(videosHref({ type: 'short', sort: 'oldest', page: 3 })).toBe('/videos?type=shorts&sort=oldest&page=3')
    expect(videosHref({ type: 'video', page: 2 })).toBe('/videos?page=2')
  })

  it('titles each filter, sort and page', () => {
    expect(videosTitle({ type: 'video', sort: 'newest', page: 1 })).toBe('Videos')
    expect(videosTitle({ type: 'short', sort: 'oldest', page: 2 })).toBe('Shorts — Oldest — Page 2')
  })
})
