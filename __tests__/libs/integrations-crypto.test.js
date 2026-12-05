/**
 * @jest-environment node
 */
import { decryptText, encryptText, needsSealing, openDoc, sealDoc } from '@/libs/integrations/crypto'

afterEach(() => delete process.env.INTEGRATIONS_ENCRYPTION_KEY)

test('with no key, nothing changes', () => {
  const doc = { accessToken: 'tok', refreshToken: '', extras: { a: 1 } }
  expect(sealDoc(doc)).toEqual(doc)
  expect(needsSealing(doc)).toBe(false)
})

test('seals tokens and extras, and opens them again', () => {
  process.env.INTEGRATIONS_ENCRYPTION_KEY = 'k'
  const doc = { network: 'shal-x', accessToken: 'tok', refreshToken: '', extras: { accessSecret: 's', pages: [{ id: '1', token: 't' }] }, lastError: 'e' }
  const sealed = sealDoc(doc)
  expect(sealed.accessToken).not.toContain('tok')
  expect(JSON.stringify(sealed)).not.toContain('accessSecret')
  expect(sealed.lastError).toBe('e')
  expect(openDoc(sealed)).toEqual(doc)
  expect(needsSealing(sealed)).toBe(false)
  expect(needsSealing(doc)).toBe(true)
})

test('plain values written before the key was set still open', () => {
  process.env.INTEGRATIONS_ENCRYPTION_KEY = 'k'
  expect(openDoc({ accessToken: 'plain', refreshToken: '', extras: { x: 1 } })).toMatchObject({ accessToken: 'plain', extras: { x: 1 } })
})

test('a wrong or missing key fails clearly', () => {
  process.env.INTEGRATIONS_ENCRYPTION_KEY = 'k'
  const text = encryptText('secret')
  expect(decryptText(text)).toBe('secret')
  delete process.env.INTEGRATIONS_ENCRYPTION_KEY
  expect(() => decryptText(text)).toThrow('INTEGRATIONS_ENCRYPTION_KEY')
})
