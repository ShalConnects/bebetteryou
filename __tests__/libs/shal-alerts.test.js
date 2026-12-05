/**
 * @jest-environment node
 */
const mockState = { linkedin: null, failed: 0, health: { paused: false } }
jest.mock('@/libs/mongo', () => ({ connectDB: async () => {} }))
jest.mock('@/libs/integrations/store', () => ({ getIntegration: async () => mockState.linkedin }))
jest.mock('@/libs/shal-outreach/store', () => ({ sendHealth: async () => mockState.health }))
jest.mock('@/models/ShalSocialPost', () => ({ __esModule: true, default: { countDocuments: async () => mockState.failed } }))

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
