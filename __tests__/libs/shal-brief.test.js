/**
 * @jest-environment node
 */
jest.mock('@/libs/lab', () => ({}))
jest.mock('@/libs/shal-learn', () => ({}))
jest.mock('@/libs/shal-today', () => ({}))
jest.mock('@/libs/social/providers/telegram', () => ({}))
jest.mock('@/libs/integrations/credentials', () => ({}))
jest.mock('@/libs/site-url', () => ({ getSiteUrl: () => 'https://site' }))

import { briefText } from '@/libs/shal-brief'

test('one headline per section, the lesson, and a link', () => {
  const news = [
    { label: 'World', items: [{ title: 'A' }, { title: 'B' }] },
    { label: 'Shopify', items: [] },
    { label: 'Tech & AI', items: [{ title: 'C' }] },
  ]
  const text = briefText(news, [{ title: 'Decoding the Dow', topic: 'Business' }], new Date('2026-12-06T10:00:00Z'))
  expect(text).toBe('ShalConnects Today, Sun 6 Dec\n\n• World: A\n• Tech & AI: C\n\nLearn: Decoding the Dow (Business)\n\nhttps://site/dashboard/shal')
})

test('the Lab reminder sits between the lesson and the link, and is left out when empty', () => {
  const when = new Date('2026-12-06T10:00:00Z')
  expect(briefText([], [], when, '🧠 Lab: "Two" is waiting')).toBe('ShalConnects Today, Sun 6 Dec\n\n\n\n🧠 Lab: "Two" is waiting\n\nhttps://site/dashboard/shal')
  expect(briefText([], [], when)).not.toContain('Lab')
})
