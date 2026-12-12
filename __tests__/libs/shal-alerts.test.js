/**
 * @jest-environment node
 */
const mockState = { linkedin: null, failed: 0, scheduled: 1, health: { paused: false } }
jest.mock('@/libs/mongo', () => ({ connectDB: async () => {} }))
jest.mock('@/libs/shal-learn', () => ({ readLearn: async () => mockState.learn }))
jest.mock('@/libs/shal-today', () => ({ bdDate: (d) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }) }))
jest.mock('@/libs/integrations/store', () => ({ getIntegration: async () => mockState.linkedin }))
jest.mock('@/libs/shal-outreach/store', () => ({ sendHealth: async () => mockState.health }))
jest.mock('@/models/ShalSocialPost', () => ({ __esModule: true, default: { countDocuments: async (q) => (q.status === 'pending' ? mockState.scheduled : mockState.failed) } }))

import { shalAlerts } from '@/libs/shal-social/alerts'

const NOW = Date.parse('2026-12-05T00:00:00Z')

test('nothing to report when all is well', async () => {
  mockState.linkedin = { accessToken: 't', extras: { expiresAt: '2027-01-30T00:00:00Z' } }
  expect(await shalAlerts(NOW)).toEqual([])
})

test('reports an expiring LinkedIn sign-in, failed posts and paused outreach', async () => {
  mockState.linkedin = { accessToken: 't', extras: { expiresAt: '2026-12-08T00:00:00Z' } }
  mockState.failed = 2
  mockState.health = { paused: true, bad: 26, window: 100 }
  const out = await shalAlerts(NOW)
  expect(out.map((a) => a.label)).toEqual(['LinkedIn', 'Post', 'Outreach'])
  expect(out[0].text).toContain('3 days')
})

test('warns in the evening when a streak would end tonight', async () => {
  Object.assign(mockState, { linkedin: null, failed: 0, health: { paused: false } })
  mockState.learn = { streak: 4, today: [{ learned: false }] }
  const evening = Date.parse('2026-12-05T13:00:00Z') // 7 pm Bangladesh
  expect((await shalAlerts(evening)).map((a) => a.text)).toEqual(["Today's lesson isn't done. Your 4-day streak ends tonight"])
  expect(await shalAlerts(Date.parse('2026-12-05T06:00:00Z'))).toEqual([]) // noon: too early
  mockState.learn = { streak: 5, today: [{ learned: true }] }
  expect(await shalAlerts(evening)).toEqual([])
})

test('flags tomorrow when nothing is scheduled for its 8 pm run', async () => {
  Object.assign(mockState, { linkedin: null, failed: 0, health: { paused: false }, learn: null, scheduled: 0 })
  expect((await shalAlerts(Date.parse('2026-12-12T06:00:00Z'))).map((a) => a.text)).toEqual(['No post scheduled for tomorrow (Sun 13 Dec). Schedule one'])
  mockState.scheduled = 1
  expect(await shalAlerts(Date.parse('2026-12-12T06:00:00Z'))).toEqual([])
})
