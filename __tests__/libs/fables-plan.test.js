import data from '@/data/fables.json'
import { fableDescription, fableTag, shortCaption, shortDescription, shortSlots, sharedOn, isScheduled, tiktokAfter, tiktokBoard, tiktokQueue, tiktokSlots, withTiktok } from '@/libs/fables/plan'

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

  it('gives every Short without its own time a day to itself', () => {
    const slots = shortSlots(data)
    const mine = slots.filter((s) => s.parent === trend.n)
    expect(mine.map((s) => s.publishAt)).toEqual(mine.map((s) => s.at))
    const days = slots.filter((s) => !s.at).map((s) => s.publishAt)
    expect(new Set(days).size).toBe(days.length)
    expect(slots.find((s) => s.n === 25).publishAt).toBe('2027-01-03T23:00:00.000Z')
  })

  it('lists every Short oldest first, trend Shorts among the fable ones', () => {
    const times = shortSlots(data).map((s) => Date.parse(s.publishAt))
    expect(times).toEqual([...times].sort((a, b) => a - b))
  })

  it('words a trend Short as a story, not an Aesop fable', () => {
    const [short] = data.shorts.filter((s) => s.parent === trend.n)
    expect(shortCaption(short, trend)).not.toMatch(/Aesop/)
    expect(shortDescription(short, trend, 'https://youtu.be/x', data.site)).toContain('#discipline')
  })

  it('names the day of a full story that is not out yet, instead of linking it', () => {
    const early = shortDescription({ title: 'x', publishAt: '2027-01-06T23:00:00.000Z' }, { ...trend, liveAt: '2027-01-27T15:00:00Z' }, 'https://youtu.be/x', data.site)
    expect(early).toContain('from 27 January')
    expect(early).not.toContain('youtu.be/x')
  })
})

describe('tiktokQueue', () => {
  const [first, second] = shortSlots(data)
  const task = (extra = {}) => ({ link: 'https://youtu.be/x', videoUrl: 'https://blob/x.mp4', results: [], ...extra })
  const tasks = (extra) => ({ [`short-${first.n}`]: task(extra), [`short-${second.n}`]: task() })

  it('lists Shorts that are on YouTube with a file, oldest first, until marked posted on TikTok', () => {
    expect(tiktokQueue(data, tasks()).map((s) => s.n)).toEqual([first.n, second.n])
    expect(tiktokQueue(data, tasks({ results: [{ id: 'tiktok', ok: true }] })).map((s) => s.n)).toEqual([second.n])
  })

  it('skips Shorts with no YouTube link or file, and stops at the cap', () => {
    expect(tiktokQueue(data, tasks({ link: '' })).map((s) => s.n)).toEqual([second.n])
    expect(tiktokQueue(data, tasks({ videoUrl: '' })).map((s) => s.n)).toEqual([second.n])
    expect(tiktokQueue(data, tasks(), 1)).toHaveLength(1)
  })
})

describe('a TikTok post set for later', () => {
  const task = { results: [{ id: 'tiktok', ok: true, at: '2027-01-02T00:00:00Z' }, { id: 'x', ok: true }] }

  it('counts as shared only once its time has passed, but is never queued again', () => {
    expect(sharedOn(task, new Date('2027-01-01T00:00:00Z'))).toEqual(['x'])
    expect(sharedOn(task, new Date('2027-01-03T00:00:00Z'))).toEqual(['tiktok', 'x'])
    const [first] = shortSlots(data)
    expect(tiktokQueue(data, { [`short-${first.n}`]: { link: 'l', videoUrl: 'v', ...task } }).map((s) => s.n)).not.toContain(first.n)
  })
})

describe('tiktokSlots', () => {
  const day = 864e5

  it('posts one a day, an hour after the Short is live on YouTube', () => {
    const shorts = [{ publishAt: '2027-01-10T23:00:00Z' }, { publishAt: '2027-01-11T23:00:00Z' }]
    expect(tiktokSlots(shorts, new Date('2027-01-01T00:00:00Z'))).toEqual(['2027-01-11T00:00:00.000Z', '2027-01-12T00:00:00.000Z'])
  })

  it('moves times already past onto the next free days, keeping the time of day', () => {
    const shorts = [{ publishAt: '2026-12-01T23:00:00Z' }, { publishAt: '2026-12-02T23:00:00Z' }, { publishAt: '2026-12-03T23:00:00Z' }]
    const slots = tiktokSlots(shorts, new Date('2026-12-22T10:00:00Z')).map((t) => new Date(t).getTime())
    expect(new Date(slots[0]).toISOString()).toBe('2026-12-23T00:00:00.000Z')
    expect(slots[1] - slots[0]).toBe(day)
    expect(slots[2] - slots[1]).toBe(day)
  })
})

describe('TikTok panel rows', () => {
  const [first, second] = shortSlots(data)
  const task = (extra = {}) => ({ link: 'l', videoUrl: 'https://blob/x.mp4', results: [], ...extra })

  it('sets and clears the TikTok mark without touching other networks', () => {
    const results = [{ id: 'x', ok: true }]
    expect(withTiktok(results, '2027-01-02T00:00:00Z')).toEqual([{ id: 'x', ok: true }, { id: 'tiktok', ok: true, url: '', at: '2027-01-02T00:00:00Z' }])
    expect(withTiktok(withTiktok(results, 'a'), null)).toEqual(results)
    expect(withTiktok([], '2027-01-02T00:00:00Z', 'zp1')).toEqual([{ id: 'tiktok', ok: true, url: '', at: '2027-01-02T00:00:00Z', postId: 'zp1' }])
  })

  it('lists marked Shorts first, then the queue with suggested times and captions', () => {
    const tasks = { [`short-${first.n}`]: task({ results: [{ id: 'tiktok', ok: true, at: '2027-01-02T00:00:00Z' }] }), [`short-${second.n}`]: task() }
    const rows = tiktokBoard(data, tasks, 7, new Date('2027-01-01T00:00:00Z'))
    expect(rows.map((r) => [r.n, r.marked])).toEqual([[first.n, true], [second.n, false]])
    expect(rows[0].at).toBe('2027-01-02T00:00:00Z')
    expect(rows[1].caption).toContain(second.title)
    expect(rows[1].caption).toContain('#fyp')
    expect(rows[1].caption).not.toContain('#shorts')
    expect(new Date(rows[1].at) > new Date('2027-01-01T00:00:00Z')).toBe(true)
  })
})

describe('a TikTok mark with no saved time', () => {
  it('stays scheduled and out of the shared count, while other networks without a time count as shared', () => {
    const task = { results: [{ id: 'tiktok', ok: true }, { id: 'x', ok: true }] }
    expect(isScheduled(task.results[0])).toBe(true)
    expect(isScheduled(task.results[1])).toBe(false)
    expect(sharedOn(task)).toEqual(['x'])
  })
})

describe('new TikTok batches start after the last scheduled day', () => {
  const [first, second] = shortSlots(data)
  const marked = { [`short-${first.n}`]: { results: [{ id: 'tiktok', ok: true, at: '2027-01-05T00:00:00Z' }] } }

  it('finds the latest scheduled time and starts the next slot a day later', () => {
    expect(tiktokAfter(marked)).toBe(Date.parse('2027-01-05T00:00:00Z'))
    expect(tiktokAfter({})).toBe(0)
    const [at] = tiktokSlots([second], new Date('2027-01-01T00:00:00Z'), tiktokAfter(marked))
    expect(at).toBe('2027-01-06T00:00:00.000Z')
  })
})
