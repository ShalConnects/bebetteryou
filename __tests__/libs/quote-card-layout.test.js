import { layoutQuote } from '@/libs/quote-card.mjs'

/** Every character 10px wide, whatever the font. */
const ctx = { font: '', measureText: (t) => ({ width: t.length * 10 }) }
const lay = (text) => layoutQuote(ctx, text, { font: 'x', size: 10, firstCharSize: 20 }, 400)

test('a one-letter first word keeps its space after the big letter', () => {
  expect(lay('A frozen evening sky').lead).toBe(' frozen evening sky')
  expect(lay('i am here').lead).toBe(' am here')
})

test('longer first words run on from the big letter', () => {
  expect(lay('Every blank canvas').lead).toBe('very blank canvas')
})
