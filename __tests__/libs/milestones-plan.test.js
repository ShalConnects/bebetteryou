import { newlyReached, progress, stepKey } from '@/libs/milestones-plan'

const ladder = [100, 1000, 10000]

describe('progress', () => {
  it('lists the steps passed, the next one and how far along the way to it', () => {
    expect(progress(0, ladder)).toEqual({ reached: [], next: 100, pct: 0 })
    expect(progress(550, ladder)).toEqual({ reached: [100], next: 1000, pct: 50 })
    expect(progress(1000, ladder).reached).toEqual([100, 1000])
  })

  it('is complete once the top step is passed', () => {
    expect(progress(20000, ladder)).toEqual({ reached: ladder, next: null, pct: 100 })
  })
})

describe('newlyReached', () => {
  const metrics = [{ id: 'views', ladder }, { id: 'subs', ladder: [10] }]

  it('returns only steps not saved yet, and ignores a source that is down', () => {
    const saved = { [stepKey('views', 100)]: '2026-12-01' }
    expect(newlyReached(metrics, { views: 1500, subs: null }, saved)).toEqual([{ id: 'views', step: 1000 }])
    expect(newlyReached(metrics, { views: 1500, subs: 12 }, saved)).toEqual([{ id: 'views', step: 1000 }, { id: 'subs', step: 10 }])
  })
})
