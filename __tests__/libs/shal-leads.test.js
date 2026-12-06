/**
 * @jest-environment node
 */
import { pickLeads } from '@/libs/shal-leads'

const post = (title, link, source, date) => ({ title, link, source, date })

test('keeps requests for help, drops people offering their services, newest first, no repeats', async () => {
  const results = [
    [post('[Hiring] Shopify developer for theme fixes', 'r/1', 'forhire', '2026-12-05T10:00:00Z'), post('[For Hire] Shopify developer available', 'r/2', 'forhire', '2026-12-06T10:00:00Z')],
    [post('Looking for someone to redo my WooCommerce store', 'r/3', 'woocommerce', '2026-12-06T09:00:00Z'), post('[Hiring] Shopify developer for theme fixes', 'r/1', 'forhire', '2026-12-05T10:00:00Z')],
  ]
  const out = await pickLeads(async () => results.shift())
  expect(out.map((l) => l.link)).toEqual(['r/3', 'r/1'])
})

test('says clearly when every search fails', async () => {
  await expect(pickLeads(async () => Promise.reject(new Error('Reddit search 429')))).rejects.toThrow('Lead searches failed')
})
