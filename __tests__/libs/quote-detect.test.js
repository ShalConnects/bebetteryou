/**
 * @jest-environment node
 */
jest.mock('@/libs/ai', () => ({ askJson: jest.fn() }))
jest.mock('@/libs/tags-store', () => ({
  readTags: jest.fn(async () => [
    { name: 'Love', theme: 'love' },
    { name: 'Growth', theme: 'growth' },
  ]),
}))

test('detect keeps answers in order and only allows catalog tag + theme pairs', async () => {
  const { askJson } = await import('@/libs/ai')
  askJson.mockResolvedValue({
    quotes: [
      { i: 2, text: 'Grow a little every day.', author: '', tag: 'Growth', theme: 'growth' },
      { i: 1, text: 'Love is patient.', author: 'Paul', tag: 'Love', theme: 'made-up' },
    ],
  })
  const { detectQuotes } = await import('@/libs/quote-detect')
  expect(await detectQuotes(['Love is patiant.', 'Grow a litle every day.', 'Third'])).toEqual([
    { text: 'Love is patient.', author: 'Paul', tag: 'Love', theme: 'love' },
    { text: 'Grow a little every day.', author: '', tag: 'Growth', theme: 'growth' },
    { text: 'Third', author: '', tag: '', theme: '' },
  ])
})
