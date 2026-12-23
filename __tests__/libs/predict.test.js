import { cleanHabit, hoursLine, jar, phoneLine, readPrediction, resultHref } from '@/libs/predict'

const answers = { phone: 120, habit: 'guitar', swap: 20 }
const count = (list, kind) => list.filter((k) => k === kind).length

describe('predict', () => {
  it('matches the numbers said in the video', () => {
    expect(hoursLine(answers)).toBe('1,217 hours of guitar')
    expect(phoneLine(120)).toMatch(/^10 months/)
  })
  it('fills the jar from five free hours', () => {
    expect(count(jar(120), 'scroll')).toBe(40)
    expect(count(jar(100, 20), 'chosen')).toBe(7)
  })
  it('reads its own links and refuses anything else', () => {
    const params = Object.fromEntries(new URL(resultHref(answers), 'https://x.y').searchParams)
    expect(readPrediction(params)).toEqual(answers)
    expect(readPrediction({ ...params, phone: '999' })).toBeNull()
    expect(readPrediction({})).toBeNull()
  })
  it('strips links and markup from a typed habit', () => {
    expect(cleanHabit('  <b>piano</b>  https://a.b/c ')).not.toMatch(/[<>/:.]/)
  })
})
