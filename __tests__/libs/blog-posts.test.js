import fs from 'fs'
import path from 'path'
import fables from '@/data/fables.json'

jest.mock('@/libs/content', () => ({ listQuotes: jest.fn(async () => []) }))

const { getPost, listPosts, postForVideo } = require('@/libs/blog')
const { readGrid, readPosts } = require('@/libs/blog-store')

describe('blog posts', () => {
  afterEach(() => jest.useRealTimers())

  it('holds a post until its date', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-28T23:00:00Z'))
    expect(getPost('how-to-keep-new-years-resolutions')).toBeUndefined()
    jest.setSystemTime(new Date('2026-12-29T00:00:00Z'))
    expect(getPost('how-to-keep-new-years-resolutions')).toBeTruthy()
    expect(listPosts()[0].slug).toBe('how-to-keep-new-years-resolutions')
  })

  it('finds the story of a long video', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-23T00:00:00Z'))
    expect(postForVideo(1).slug).toBe('the-tortoise-and-the-hare-moral')
  })

  it('has valid rows: file name, topic, image, video and links', () => {
    const topics = new Set(readGrid().topics.map((t) => t.id))
    const videos = new Set(fables.fables.map((f) => f.n))
    const bySlug = Object.fromEntries(readPosts().map((p) => [p.slug, p]))
    for (const p of Object.values(bySlug)) {
      expect(fs.existsSync(path.join('data/blog/posts', `${p.slug}.json`))).toBe(true)
      expect(topics).toContain(p.topic)
      expect(fs.existsSync(path.join('public', p.image))).toBe(true)
      if (p.video) expect(videos).toContain(p.video)
      for (const b of p.blocks.filter((x) => x.href?.startsWith('/blog/'))) expect(bySlug[b.href.slice(6)]).toBeTruthy()
    }
  })
})
