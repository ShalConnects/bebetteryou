/**
 * @jest-environment node
 */
jest.mock('@/libs/mongo', () => ({ connectDB: async () => {} }))
jest.mock('@/libs/integrations/store', () => ({ getIntegration: async () => null, saveIntegration: async () => {}, markIntegrationOk: async () => {} }))
jest.mock('@/models/ShalSocialPost', () => ({ __esModule: true, default: {} }))

import { facebookPage } from '@/libs/shal-social/run'

const reply = (data, ok = true) => ({ ok, json: async () => data })

test('a login token is swapped for the Page token', async () => {
  global.fetch = jest.fn().mockResolvedValue(reply({ id: '9', name: 'Pg', access_token: 'PAGE' }))
  expect(await facebookPage('USER', '9')).toEqual({ pageName: 'Pg', pageToken: 'PAGE' })
})

test('a Page token already is one: kept as pasted', async () => {
  global.fetch = jest.fn().mockResolvedValue(reply({ id: '9', name: 'Pg' }))
  expect(await facebookPage('PAGE', '9')).toEqual({ pageName: 'Pg' })
})

test('with no Page ID it uses the only Page, and asks when there are several', async () => {
  global.fetch = jest.fn().mockResolvedValue(reply({ data: [{ id: '1', name: 'A', access_token: 'T1' }] }))
  expect(await facebookPage('USER')).toEqual({ pageId: '1', pageName: 'A', pageToken: 'T1' })
  global.fetch = jest.fn().mockResolvedValue(reply({ data: [{ id: '1' }, { id: '2' }] }))
  await expect(facebookPage('USER')).rejects.toThrow('2 Pages')
})
