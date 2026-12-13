import { hasChat, ideaText, isResearchDay, rankShorts, seconds } from '@/libs/yt-trends/plan'

const video = (id, channelId, views, duration = 'PT30S') => ({
  id,
  snippet: { title: id, channelId },
  statistics: { viewCount: String(views) },
  contentDetails: { duration },
})

describe('yt trends', () => {
  it('ranks by views for the channel size, one per channel, Shorts only', () => {
    const videos = [video('big', 'a', 90000), video('small', 'b', 40000), video('twice', 'b', 100), video('long', 'c', 9e9, 'PT10M'), video('old', 'd', 9e9)]
    const out = rankShorts(videos, { a: 1_000_000, b: 2000 }, { count: 5, maxSeconds: 180, skip: (v) => v.id === 'old' })
    expect(out.map((v) => v.id)).toEqual(['small', 'big'])
    expect(seconds('PT2M5S')).toBe(125)
  })

  it('keeps a usable chat and falls back to the topic', () => {
    const chat = ideaText({ id: 'x', title: 'T' }, 'title: A\nme: hi 👇\nlesson: Go.')
    expect(chat).toBe('title: A\nme: hi \nlesson: Go.\nsource: https://youtu.be/x')
    expect(hasChat(ideaText({ id: 'x', title: 'T' }))).toBe(false)
  })

  it('runs on Monday and Thursday, Bangladesh time', () => {
    expect(isResearchDay(new Date('2026-12-13T18:01:00Z'))).toBe(true)
    expect(isResearchDay(new Date('2026-12-15T10:00:00Z'))).toBe(false)
  })
})
