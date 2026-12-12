import { rayWhen } from '@/libs/ray/public'

test('next Ray video reads as today, tomorrow or a weekday', () => {
  const now = new Date('2026-12-12T09:00:00Z')
  expect(rayWhen('2026-12-12T14:00:00Z', now)).toBe('today')
  expect(rayWhen('2026-12-13T14:00:00Z', now)).toBe('tomorrow')
  expect(rayWhen('2026-12-14T14:00:00Z', now)).toBe('Monday')
})
