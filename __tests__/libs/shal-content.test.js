import { calendarDays, contentByDay, contentHistory, contentTodos, videoBadge, videoPosts, withYoutube } from '@/libs/shal-content/plan'

const now = Date.parse('2026-12-24T10:00:00Z')
const video = (o) => ({ id: 'v', title: 'Pan', stage: 'scheduled', publishAt: '2026-12-26T14:00:00Z', done: {}, ...o })
const post = (o) => ({ id: 'p', text: 'Hello', status: 'pending', runAt: '2026-12-25T14:00:00Z', ...o })

describe('ShalConnects content calendar', () => {
  it('puts posts and videos on their Bangladesh day, videos first, and leaves undated videos out', () => {
    const late = video({ publishAt: '2026-12-25T19:00:00Z' }) // 1 am on the 26th in Bangladesh
    const byDay = contentByDay({ videos: [late, video({ publishAt: null })], posts: [post(), post({ runAt: '2026-12-26T14:00:00Z' })] }, now)
    expect(Object.keys(byDay).sort()).toEqual(['2026-12-25', '2026-12-26'])
    expect(byDay['2026-12-26'].map((r) => r.kind)).toEqual(['video', 'post'])
  })

  it('reads the per-network results of a post that went out', () => {
    const done = post({ status: 'done', runAt: '2026-12-22T14:00:00Z', results: { x: { ok: true } } })
    expect(contentByDay({ posts: [done] }, now)['2026-12-22'][0].badge).toEqual(['default', 'Posted'])
  })

  it('shows two weeks, stretches to the last planned item and adds past days', () => {
    expect(calendarDays({}, false, now)).toHaveLength(14)
    expect(calendarDays({ '2027-01-12': [] }, false, now).at(-1).key).toBe('2027-01-12')
    expect(calendarDays({ '2026-12-20': [] }, true, now)).toHaveLength(28)
  })

  it('treats a scheduled video as live once its time passed, and flags one that missed its date', () => {
    const past = '2026-12-24T09:00:00Z'
    expect(videoBadge(video({ publishAt: past }), now)).toEqual(['warn', 'Live · 2 to do'])
    expect(videoBadge(video({ publishAt: past, done: { description: true, comment: true } }), now)).toEqual(['default', 'Live'])
    expect(videoBadge(video({ publishAt: past, stage: 'voice' }), now)).toEqual(['danger', 'Late'])
  })

  it('keeps a history of what went out or failed, newest first', () => {
    const history = contentHistory(
      {
        videos: [video(), video({ title: 'Live one', publishAt: '2026-12-23T14:00:00Z' }), video({ stage: 'voice', publishAt: '2026-12-23T14:00:00Z' })],
        posts: [post(), post({ text: 'Failed', status: 'failed', runAt: '2026-12-24T09:00:00Z' }), post({ text: 'Sent', status: 'done', runAt: '2026-12-22T14:00:00Z' })],
      },
      now
    )
    expect(history.map((r) => r.text)).toEqual(['Failed', 'Live one', 'Sent'])
  })

  it('goes by what YouTube says: its date, its real state, or a problem to look at', () => {
    expect(withYoutube(video(), { privacyStatus: 'private', publishAt: '2026-12-28T14:00:00Z' })).toMatchObject({ stage: 'scheduled', publishAt: '2026-12-28T14:00:00Z' })
    expect(withYoutube(video(), { privacyStatus: 'public' }).stage).toBe('live')
    const lost = withYoutube(video(), undefined)
    expect(videoBadge(lost, now)).toEqual(['danger', 'Check YouTube'])
    expect(contentTodos({ videos: [lost] }, now)[0].text).toBe('Pan: not found on YouTube')
  })

  it('offers a teaser the day before without the private link, and a launch post with it the day after', () => {
    const [teaser, launch] = videoPosts(video({ link: 'https://youtu.be/abc' }), now)
    expect([teaser.date, launch.date]).toEqual(['2026-12-25', '2026-12-27'])
    expect(teaser.text).not.toContain('youtu.be')
    expect(launch.text).toContain('https://youtu.be/abc')
    expect(videoPosts(video({ publishAt: '2026-12-20T14:00:00Z' }), now)).toEqual([])
  })

  it('lists only what needs a hand', () => {
    const todos = contentTodos(
      {
        videos: [video(), video({ stage: 'voice' }), video({ stage: 'voice', publishAt: '2027-01-05T14:00:00Z' }), video({ stage: 'live', done: { description: true } })],
        posts: [post(), post({ status: 'failed' })],
      },
      now
    )
    expect(todos.map((t) => `${t.when} ${t.text}`)).toEqual(['Now Post failed: Hello', 'Soon Pan: still at voice, due Sat 26 Dec, 8:00 pm', 'Now Pan: pin the comment'])
  })
})
