import { cardCorner, cardId, cardNumber, isThought } from '@/libs/thought'
import { postCard } from '@/libs/social'

jest.mock('@/libs/integrations/status', () => ({ listIntegrationStatus: jest.fn() }))

test("Shal's Thoughts are told apart by author, whatever the spacing or capitals", () => {
  expect([isThought({ author: 'Shal' }), isThought({ author: ' shal ' }), isThought({ author: 'Seneca' })]).toEqual([true, true, false])
})

test('thoughts have their own number, label and file', () => {
  expect([cardNumber({ n: 3, author: 'Shal' }), cardNumber({ n: 57 })]).toEqual(['Thought #3', '#57'])
  expect([cardCorner({ n: 3, author: 'Shal' }), cardCorner({ n: 57 })]).toEqual(['Thought #3', 57])
  expect(cardId(3, true)).toEqual({ slug: 'thought-3', file: 'thought3.jpg' })
  expect(cardId(57, false)).toEqual({ slug: 'bby-57', file: 'bby57.jpg' })
})

test('a thought is never posted automatically', async () => {
  expect(await postCard({ slug: 'thought-1', n: 1, author: 'Shal' })).toEqual([])
})
