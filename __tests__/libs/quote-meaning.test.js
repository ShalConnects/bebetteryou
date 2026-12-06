jest.mock('next/cache', () => ({ revalidatePath: jest.fn() }))
jest.mock('@/libs/ai', () => ({ askJson: jest.fn(async ({ prompt }) => ({ items: JSON.parse(prompt).map((q) => ({ id: q.id, meaning: ` Note for ${q.id}. ` })) })) }))
const store = [
  { slug: 'a', n: 1, text: 'Keep going.', status: 'published' },
  { slug: 'b', n: 2, text: 'Rest.', meaning: 'Done already.' },
  { slug: 'c', n: 3, text: '', status: 'published' },
  { slug: 'd', n: 4, text: 'Draft card.', status: 'draft' },
]
jest.mock('@/libs/quotes-store', () => ({ readQuotes: jest.fn(async () => store), appendQuote: jest.fn(async () => {}) }))
import { appendQuote } from '@/libs/quotes-store'
import { fillMeanings } from '@/libs/quote-meaning'

test('writes notes only for public cards with words and no note', async () => {
  const dry = await fillMeanings({ dry: true })
  expect(dry.items.map((i) => i.slug)).toEqual(['a'])
  expect(appendQuote).not.toHaveBeenCalled()
  const run = await fillMeanings()
  expect(run).toMatchObject({ written: 1, left: 0 })
  expect(appendQuote).toHaveBeenCalledWith(expect.objectContaining({ slug: 'a', meaning: 'Note for a.' }))
})
