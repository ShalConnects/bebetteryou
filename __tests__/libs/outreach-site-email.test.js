/**
 * @jest-environment node
 */
jest.mock('@/libs/mongo', () => ({ connectDB: async () => {} }))
jest.mock('@/models/ShalOutreach', () => ({}))
jest.mock('@/libs/shal-outreach/store.js', () => ({}))

import { emailsIn, siteEmails } from '@/libs/shal-outreach/site-email'

test('keeps only useful addresses on the business domain, general inbox first', () => {
  const html = 'bob@shop.com <a href="mailto:info&#64;shop.com">x</a> \\u003ehello@shop.com careers@shop.com talent@shop.com firstname@shop.com me@gmail.com dev@theme.io logo@2x.png'
  expect(emailsIn(html, 'shop.com')).toEqual(['info@shop.com', 'hello@shop.com', 'bob@shop.com'])
  // 'a@b.co' hidden by Cloudflare with key 0x10
  const hex = '10' + [...'a@b.co'].map((c) => (c.charCodeAt(0) ^ 0x10).toString(16).padStart(2, '0')).join('')
  expect(emailsIn(`<span data-cfemail="${hex}">`, 'b.co')).toEqual(['a@b.co'])
})

test('opens the contact page when the homepage shows no address, and reports a closed site', async () => {
  const pages = { 'https://shop.com': '<a href="/pages/contact-us">Contact</a>', 'https://shop.com/pages/contact-us': 'sales@shop.com' }
  global.fetch = jest.fn(async (url) => ({ ok: url in pages, url, text: async () => pages[url] }))
  expect(await siteEmails('shop.com')).toEqual(['sales@shop.com'])
  global.fetch = jest.fn().mockRejectedValue(new Error('ENOTFOUND'))
  expect(await siteEmails('shop.com')).toBeNull()
})
