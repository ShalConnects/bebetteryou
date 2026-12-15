import data from '@/data/fables.json'
import { fableDescription, fableTag, shortCaption, shortDescription, shortSlots } from '@/libs/fables/plan'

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
