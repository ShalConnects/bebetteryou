/**
 * @jest-environment node
 */
jest.mock('@/libs/mongo', () => ({ connectDB: async () => {} }))
jest.mock('@/models/ShalDay', () => ({ __esModule: true, default: {} }))
const mockAsk = jest.fn()
jest.mock('@/libs/ai', () => ({ askJson: (...a) => mockAsk(...a) }))

import { findArticle, writeLesson } from '@/libs/shal-learn'
import { streak } from '@/libs/shal-today'

const reply = (data) => ({ ok: true, json: async () => data })
const article = { title: 'Bayt al-Hikma', text: 'x'.repeat(2000), url: 'u' }

test('finds a long-enough article, skipping stubs', async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValueOnce(reply({ query: { search: [{ title: 'Stub' }] } }))
    .mockResolvedValueOnce(reply({ query: { pages: [{ extract: 'short' }] } }))
    .mockResolvedValueOnce(reply({ query: { search: [{ title: 'House of Wisdom' }] } }))
    .mockResolvedValueOnce(reply({ query: { pages: [{ extract: 'y'.repeat(9000) }] } }))
  const a = await findArticle({ label: 'Islamic history', searches: ['caliphate'] }, () => 0)
  expect(a.title).toBe('House of Wisdom')
  expect(a.text).toHaveLength(6000)
  expect(a.url).toBe('https://en.wikipedia.org/wiki/House_of_Wisdom')
})

test('accepts a complete lesson and rejects a broken one', async () => {
  mockAsk.mockResolvedValueOnce({ title: 'T', paragraphs: ['a', 'b', 'c'], game: { type: 'quiz', questions: [{ q: 'Q', options: ['a', 'b'], answer: 1 }] } })
  expect((await writeLesson(article, 'quiz')).title).toBe('T')
  mockAsk.mockResolvedValueOnce({ title: 'T', paragraphs: ['a', 'b'], game: { type: 'chrono', events: [{ text: 'e', year: 'soon' }] } })
  await expect(writeLesson(article, 'chrono')).rejects.toThrow('incomplete')
})

test('streak counts days in a row ending today or yesterday', () => {
  expect(streak(['2026-12-06', '2026-12-05', '2026-12-03'], '2026-12-06')).toBe(2)
  expect(streak(['2026-12-05', '2026-12-04'], '2026-12-06')).toBe(2)
  expect(streak(['2026-12-03'], '2026-12-06')).toBe(0)
})
