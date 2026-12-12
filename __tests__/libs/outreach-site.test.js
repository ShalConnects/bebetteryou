/**
 * @jest-environment node
 */
jest.mock('@/libs/mongo', () => ({ connectDB: async () => {} }))
jest.mock('@/libs/secret', () => ({ kickCron: async () => {} }))
jest.mock('@/models/ShalOutreach', () => ({ ShalOutreachContact: {} }))
jest.mock('@/libs/shal-outreach/store.js', () => ({}))

import { checkSite } from '@/libs/shal-outreach/site'
import { outreachLetter } from '@/libs/shal-outreach/letter'

const page = (html, status = 200) => ({ status, text: async () => html })
const body = (extra) => `<html><head><title>Shop</title></head><body>${'x'.repeat(300)}${extra}</body></html>`

test('tells live stores, plain sites, parked and dead domains apart', async () => {
  global.fetch = jest.fn().mockResolvedValue(page(body('<script src="https://cdn.shopify.com/s/x.js">')))
  expect(await checkSite('a.com')).toMatchObject({ live: true, platform: 'shopify' })
  global.fetch = jest.fn().mockResolvedValue(page(body('/wp-content/plugins/woocommerce/')))
  expect(await checkSite('a.com')).toMatchObject({ live: true, platform: 'woocommerce' })
  global.fetch = jest.fn().mockResolvedValue(page(body('')))
  expect(await checkSite('a.com')).toMatchObject({ live: true, platform: 'site' })
  global.fetch = jest.fn().mockResolvedValue(page(body('This domain is for sale!')))
  expect(await checkSite('a.com')).toEqual({ live: false })
  global.fetch = jest.fn().mockRejectedValue(new Error('ENOTFOUND'))
  expect(await checkSite('a.com')).toEqual({ live: false })
})

test('the email names their site and fits the platform', () => {
  const store = outreachLetter({ email: 'jo@magicalelves.com', platform: 'shopify' })
  expect(store.subject).toBe('Quick idea for magicalelves.com')
  expect(store.text).toContain('look at the store.')
  expect(store.text).toContain('custom Shopify OS 2.0 theme built to a strict UI spec')
  expect(store.text).toMatch(/^Hi,/)
  const site = outreachLetter({ name: 'Bob', email: 'bob@bobsmithtoyota.com', platform: 'wordpress' })
  expect(site.text).toMatch(/^Hi Bob,/)
  expect(site.text).toContain('look at the site.')
  expect(site.html).not.toContain('<img')
})

test('a personal email opens with the business and its finding, and falls back when the AI gives nothing', async () => {
  const personal = { platform: 'shopify', subject: 'magical elves and speed', opener: 'You make custom elf costumes.', finding: 'The homepage took 6.2s to load.', tip: 'Compress the hero image.' }
  const mail = outreachLetter({ email: 'jo@magicalelves.com', platform: 'shopify', personal })
  expect(mail.subject).toBe('magical elves and speed')
  expect(mail.text).toContain('You make custom elf costumes.\n\nThe homepage took 6.2s to load. Compress the hero image.')
  expect(mail.text).toContain("I've run ShalConnects since 2017")
  expect(mail.text).toContain('the other things')
  expect(outreachLetter({ email: 'jo@magicalelves.com', personal: null }).subject).toBe('Quick idea for magicalelves.com')
})

test('agencies get the white-label pitch, never a critique of their site', () => {
  const mail = outreachLetter({ email: 'hi@northwind.agency', track: 'agency', personal: { subject: 'overflow shopify help for Northwind', opener: 'Saw that Northwind builds Shopify stores for outdoor brands.' } })
  expect(mail.subject).toBe('overflow shopify help for Northwind')
  expect(mail.text).toContain('white-label')
  expect(mail.text).toContain('You keep the client')
  expect(outreachLetter({ email: 'hi@northwind.agency', track: 'agency' }).subject).toBe('Overflow Shopify help for northwind.agency')
})
