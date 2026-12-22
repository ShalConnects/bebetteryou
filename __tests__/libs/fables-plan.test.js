import data from '@/data/fables.json'
import { fableDescription, fableTag, shortCaption, shortDescription, shortSlots, tiktokQueue } from '@/libs/fables/plan'

const trend = data.fables.find((f) => f.series)
const links = Object.fromEntries(data.fables.map((f) => [f.n, `https://youtu.be/${f.n}`]))
const after = new Date('2027-01-01')

describe('fables plan', () => {
  it('labels a fable by number and a trend video by its series', () => {
    expect(fableTag(data.fables[0])).toBe('#1')
    expect(fableTag(trend)).toBe('Trend 1')
  })

  it('keeps the trend video out of fable lists and skips empty chapters', () => {
    expect(fableDescription(data.fables[0], data, links, after)).not.toContain(trend.name)
    const own = fableDescription(trend, data, links, after)
    expect(own).not.toContain('Chapters:')
    expect(own).toContain('More BeBetterYou fables')
    expect(own).toContain('Subscribe for the next story.')
  })

  it('keeps the own time of a trend Short and leaves the fable Shorts where they were', () => {
    const slots = shortSlots(data)
    const mine = slots.filter((s) => s.parent === trend.n)
    expect(mine.map((s) => s.publishAt)).toEqual(mine.map((s) => s.at))
    expect(slots.find((s) => s.n === 25).publishAt).toBe('2027-01-01T23:00:00.000Z')
  })

  it('words a trend Short as a story, not an Aesop fable', () => {
    const [short] = data.shorts.filter((s) => s.parent === trend.n)
    expect(shortCaption(short, trend)).not.toMatch(/Aesop/)
    expect(shortDescription(short, trend, 'https://youtu.be/x', data.site)).toContain('#discipline')
  })
})

describe('tiktokQueue', () => {
  const now = new Date('2026-12-22T00:00:00Z')
  const first = shortSlots(data)[0]
  const task = (extra = {}) => ({ link: 'https://youtu.be/x', videoUrl: 'https://blob/x.mp4', results: [], ...extra })

  it('lists Shorts that are on YouTube with a file, until marked posted on TikTok', () => {
    const key = `short-${first.n}`
    expect(tiktokQueue(data, { [key]: task() }, new Date('2030-01-01'), 7).map((s) => s.n)).toEqual([first.n])
    expect(tiktokQueue(data, { [key]: task({ results: [{ id: 'tiktok', ok: true }] }) }, new Date('2030-01-01'), 7)).toEqual([])
  })

  it('skips Shorts with no YouTube link or file, and ones further ahead than the window', () => {
    const key = `short-${first.n}`
    expect(tiktokQueue(data, { [key]: task({ link: '' }) }, now, 7)).toEqual([])
    expect(tiktokQueue(data, { [key]: task({ videoUrl: '' }) }, now, 7)).toEqual([])
    expect(tiktokQueue(data, { [key]: task() }, new Date('2020-01-01'), 7)).toEqual([])
  })
})
