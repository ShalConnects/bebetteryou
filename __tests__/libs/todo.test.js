import { todoItems } from '@/libs/content-calendar'

const now = new Date('2026-12-14T15:00:00Z') // 9 pm Bangladesh
const fables = {
  shorts: [],
  shortsFrom: '2026-12-01T00:00:00Z',
  fables: [
    { n: 101, series: 'Trend 1', name: 'Discipline', liveAt: '2026-12-14T15:00:00Z' },
    { n: 6, name: 'Later', liveAt: '2026-12-15T15:00:00Z' },
  ],
}
const chat = (id, day, pinned = false) => ({ id, day, pinned, text: `title: ${id}\nme: hi\nlesson: go\nask: you` })

describe('today to-do', () => {
  it('lists only what is due by today, earliest first', () => {
    const items = todoItems(
      {
        fables,
        chats: [chat('Tonight', '2026-12-14'), chat('Tomorrow', '2026-12-15'), chat('Done', '2026-12-13', true)],
        tasks: { 'fable-101': { done: { comment: true } } },
      },
      now
    )
    expect(items.map((i) => [i.id, i.when])).toEqual([
      ['fable-101', 'Now'],
      ['chat-Tonight', '11:00 PM'],
    ])
    expect(items[0].text).toBe('Trend 1 Discipline: update description, upload .srt, add to playlist')
  })

  it('drops a scheduled chat from the list until its post time, then asks for the comment', () => {
    const scheduled = { ...chat('Sched', '2026-12-14'), scheduled: true }
    const before = todoItems({ fables, chats: [scheduled] }, new Date('2026-12-14T10:00:00Z'))
    expect(before.map((i) => i.id)).not.toContain('chat-Sched')
    const after = todoItems({ fables, chats: [scheduled] }, new Date('2026-12-14T17:30:00Z'))
    expect(after.find((i) => i.id === 'chat-Sched').text).toBe('Sched: pin the comment')
  })

  it('is empty once everything is ticked', () => {
    const done = { comment: true, description: true, srt: true, playlist: true }
    expect(todoItems({ fables, tasks: { 'fable-101': { done } } }, now)).toEqual([])
  })
})
