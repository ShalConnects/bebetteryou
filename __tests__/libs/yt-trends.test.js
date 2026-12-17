import { laneChips } from '@/libs/content-calendar'
import { chatAlerts, chatName, ideaText, nextFreeDay, rankShorts, seconds, uploadKit } from '@/libs/yt-trends/plan'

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

  it('keeps a usable chat and drops anything else', () => {
    const chat = ideaText({ id: 'x', title: 'T' }, 'title: A\nme: hi 👇\nlesson: Go.')
    expect(chat).toBe('title: A\nme: hi \nlesson: Go.\nsource: https://youtu.be/x')
    expect(ideaText({ id: 'x', title: 'T' })).toBe('')
  })

  it('turns a chat into one command and the upload texts', () => {
    const kit = uploadKit('title: Inner Peace\nme: Get up!now\nlesson: let go / keep pens\nask: can you forgive petty things')
    expect(kit.command).toContain("cat > fables/chats/inner-peace.txt <<'END_OF_CHAT'\ntitle: Inner Peace\nme: Get up! now")
    expect(kit.command.endsWith('END_OF_CHAT\nsh fables/_pipeline/chat.sh inner-peace')).toBe(true)
    expect(kit.fields.map(([, v]) => v)).toEqual([
      'Inner Peace 😅 Me vs My Brain #shorts',
      'Let go. Keep pens. Can you forgive petty things? #motivation #selfimprovement',
      'Can you forgive petty things? Tell me yours 👇',
    ])
  })

  it('gives each series its own title, description and pin comment', () => {
    const night = uploadKit('title: Late Night Grind\nseries: night\nbrain: hi\nme: yo\nlesson: rest counts / hustle smart\nask: sleep or grind')
    expect(night.series).toBe('Late Night Grind')
    expect(night.fields.map(([, v]) => v)).toEqual([
      'Late Night Grind 🌙 #shorts',
      'Rest counts. Hustle smart. Sleep or grind? Late Night Grind: the thoughts that hit after midnight. #latenight #motivation #selfimprovement',
      'Sleep or grind? Tell me yours, night owls 🌙',
    ])
    const morning = uploadKit('title: Snooze Diary\nseries: Morning\nhook: FINE I AM UP\nme: Alarm one.\nlesson: small steps / big wins\nask: your first move')
    expect(morning.fields.map(([, v]) => v)).toEqual([
      'Snooze Diary ☀️ Morning Grind #shorts',
      'Small steps. Big wins. Your first move? Morning Grind: small wins before the day starts. #morning #motivation #selfimprovement',
      'Your first move? Tell me your first move of the day ☀️',
    ])
    expect(chatName('title: Snooze Diary\nseries: morning\nlesson: x')).toBe('Morning Grind · Snooze Diary')
    // An unknown series is treated like an older chat.
    expect(uploadKit('title: A\nseries: constructor\nme: hi\nlesson: Go.').series).toBe('')
  })

  it('plans a copied chat on the next free day of the calendar', () => {
    expect(nextFreeDay(['2026-12-31', '2027-01-01'], '2026-12-31')).toBe('2027-01-02')
    const idea = { text: 'title: Inner Peace\nlesson: Go.', day: '2026-12-14', done: false }
    const [chip] = laneChips({ fables: { fables: [] }, chats: [idea] }, new Date('2026-12-13T10:00:00Z'))['2026-12-14']
    expect(chip).toMatchObject({ lane: 'short', editor: 'chat', text: 'YT chat · Inner Peace · 11 pm', badge: ['muted', 'Planned'] })
  })

  it('reminds to pin from 11 pm Bangladesh until ticked', () => {
    const ideas = [{ text: 'title: Inner Peace\nlesson: Go.', day: '2026-12-14', done: false }]
    expect(chatAlerts(ideas, new Date('2026-12-14T16:59:00Z'))).toEqual([])
    expect(chatAlerts(ideas, new Date('2026-12-14T17:00:00Z'))[0].text).toBe('Inner Peace: post and pin the comment')
    // Copying ticks the idea (`done`); only the pin tick ends the reminder.
    expect(chatAlerts([{ ...ideas[0], done: true }], new Date('2026-12-20T00:00:00Z'))).toHaveLength(1)
    expect(chatAlerts([{ ...ideas[0], pinned: true }], new Date('2026-12-20T00:00:00Z'))).toEqual([])
  })
})
