import { createCanvas } from '@napi-rs/canvas'
import { renderWeekCollage } from '@/libs/week-collage.mjs'

const card = () => createCanvas(40, 50).toBuffer('image/jpeg')

test('a 7-card week makes a 6-card, 2 × 3 image', async () => {
  const six = await renderWeekCollage(Array.from({ length: 6 }, card))
  const seven = await renderWeekCollage(Array.from({ length: 7 }, card))
  expect([seven.width, seven.height]).toEqual([six.width, six.height])
  expect(seven.width).toBe(24 * 2 + 2 * 520 + 16)
  expect(seven.height).toBe(24 * 2 + 3 * 650 + 2 * 16)
})
