/**
 * @jest-environment node
 */
import { pickLeads } from '@/libs/shal-leads'

const entry = (title, link, sub, updated) =>
  `<entry><category term="${sub}" label="${sub}"/><link href="${link}"/><title>${title}</title><updated>${updated}</updated></entry>`
const feed = (...entries) => `<feed>${entries.join('')}</feed>`

test('keeps requests for help, drops people offering their services, newest first, no repeats', async () => {
  const a = feed(
    entry('[Hiring] Shopify developer for theme fixes', 'https://r/1', 'forhire', '2026-12-05T10:00:00Z'),
    entry('[For Hire] Shopify developer available', 'https://r/2', 'forhire', '2026-12-06T10:00:00Z')
  )
  const b = feed(
    entry('Looking for someone to redo my WooCommerce store', 'https://r/3', 'woocommerce', '2026-12-06T09:00:00Z'),
    entry('[Hiring] Shopify developer for theme fixes', 'https://r/1', 'forhire', '2026-12-05T10:00:00Z')
  )
  const reads = [a, b]
  const out = await pickLeads(async () => reads.shift())
  expect(out.map((l) => l.link)).toEqual(['https://r/3', 'https://r/1'])
  expect(out[0]).toMatchObject({ source: 'woocommerce', title: 'Looking for someone to redo my WooCommerce store' })
})
