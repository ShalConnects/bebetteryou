/**
 * @jest-environment node
 */
jest.mock('next/headers', () => ({ cookies: async () => ({}) }))
jest.mock('@/libs/auth-helpers', () => ({ requireAdmin: async () => ({}) }))
jest.mock('@/libs/integrations/store', () => ({ getIntegration: async () => null, saveIntegration: async () => {} }))

import { authUrl, finish, isShalSignIn } from '@/libs/shal-social/connect'

const app = { id: 'id', secret: 'sec' }
const reply = (data, ok = true) => ({ ok, status: ok ? 200 : 400, json: async () => data })

afterEach(() => jest.restoreAllMocks())

test('sign-in links ask for the posting scopes', () => {
  expect(authUrl.linkedin({ id: 'i', redirectUri: 'https://x/cb', state: 's' })).toContain('w_member_social')
  expect(authUrl.facebook({ id: 'i', redirectUri: 'https://x/cb', state: 's' })).toContain('pages_manage_posts')
})

test('LinkedIn: code becomes a token, member ID and expiry', async () => {
  global.fetch = jest.fn()
    .mockResolvedValueOnce(reply({ access_token: 'tok', expires_in: 5184000 }))
    .mockResolvedValueOnce(reply({ sub: 'abc', name: 'Sal K' }))
  const out = await finish.linkedin({ code: 'c', redirectUri: 'r' }, app)
  expect(out.accessToken).toBe('tok')
  expect(out.extras).toMatchObject({ memberId: 'abc', name: 'Sal K' })
  expect(new Date(out.extras.expiresAt) > new Date()).toBe(true)
})

test('Facebook: one Page is picked automatically, several wait for a choice', async () => {
  const run = (pages) => {
    global.fetch = jest.fn()
      .mockResolvedValueOnce(reply({ access_token: 'short' }))
      .mockResolvedValueOnce(reply({ access_token: 'long' }))
      .mockResolvedValueOnce(reply({ data: pages }))
    return finish.facebook({ code: 'c', redirectUri: 'r' }, app)
  }
  const one = await run([{ id: '1', name: 'A', access_token: 'pt1' }])
  expect(one).toMatchObject({ accessToken: 'pt1', extras: { pageId: '1', pageName: 'A' } })
  const two = await run([{ id: '1', name: 'A', access_token: 'pt1' }, { id: '2', name: 'B', access_token: 'pt2' }])
  expect(two.accessToken).toBe('')
  expect(two.extras.pages).toHaveLength(2)
})

test('YouTube: the personal sign-in is told apart from BeBetterYou\'s, and keeps the channel name', async () => {
  const at = (query) => isShalSignIn(new URL(`https://x/cb${query}`))
  expect([at('?for=shal'), at('?state=shal-1&code=c'), at('?state=1&code=c'), at('')]).toEqual([true, true, false, false])
  global.fetch = jest.fn()
    .mockResolvedValueOnce(reply({ access_token: 'a', refresh_token: 'r' }))
    .mockResolvedValueOnce(reply({ items: [{ id: 'UC1', snippet: { title: 'Sal K', customUrl: '@shalconnects' } }] }))
  expect(await finish.youtube({ code: 'c', redirectUri: 'r' }, app)).toEqual({ refreshToken: 'r', extras: { channelId: 'UC1', name: 'Sal K (@shalconnects)' } })
})

test('Facebook: no Pages is a clear error', async () => {
  global.fetch = jest.fn()
    .mockResolvedValueOnce(reply({ access_token: 's' }))
    .mockResolvedValueOnce(reply({ access_token: 'l' }))
    .mockResolvedValueOnce(reply({ data: [] }))
  await expect(finish.facebook({ code: 'c', redirectUri: 'r' }, app)).rejects.toThrow('No Facebook Pages')
})
