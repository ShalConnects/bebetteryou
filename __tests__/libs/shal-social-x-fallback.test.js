/**
 * @jest-environment node
 */
let mockPersonal = null
const main = { accessToken: 'main', extras: { apiKey: 'k', apiSecret: 's', accessSecret: 'a' } }

jest.mock('@/libs/integrations/store', () => ({
  getIntegration: async (network) => (network === 'x' ? main : network === 'shal-x' ? mockPersonal : null),
}))

import { resolveXKeys } from '@/libs/integrations/credentials'

describe('personal X keys', () => {
  it('uses the main X connection when no personal keys are saved', async () => {
    mockPersonal = null
    expect((await resolveXKeys('shal-')).token).toBe('main')
  })

  it('prefers personal keys once saved, and the main account is unchanged', async () => {
    mockPersonal = { accessToken: 'mine', extras: { apiKey: 'pk', apiSecret: 'ps', accessSecret: 'pa' } }
    expect((await resolveXKeys('shal-')).token).toBe('mine')
    expect((await resolveXKeys()).token).toBe('main')
  })
})
