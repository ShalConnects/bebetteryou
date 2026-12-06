/**
 * @jest-environment node
 */
import { pickLeads } from '@/libs/shal-leads'

const entry = (title, url, updated) =>
  `<entry><title type="html">${title}</title><link href="https://www.google.com/url?rct=j&amp;sa=t&amp;url=${encodeURIComponent(url)}&amp;ct=ga"/><updated>${updated}</updated></entry>`
const feed = (...e) => `<feed>${e.join('')}</feed>`

test('keeps requests for help, drops people offering services, unwraps Google links, newest first, no repeats', async () => {
  const reads = [
    feed(entry('<b>Looking for</b> a Shopify developer', 'https://www.reddit.com/r/shopify/1', '2026-12-05T10:00:00Z'), entry('Shopify developer for hire', 'https://x.com/2', '2026-12-06T10:00:00Z')),
    feed(entry('Need help redoing my WooCommerce store', 'https://forum.example.com/3', '2026-12-06T09:00:00Z'), entry('<b>Looking for</b> a Shopify developer', 'https://www.reddit.com/r/shopify/1', '2026-12-05T10:00:00Z')),
  ]
  const out = await pickLeads(['a', 'b'], async () => reads.shift())
  expect(out.map((l) => l.link)).toEqual(['https://forum.example.com/3', 'https://www.reddit.com/r/shopify/1'])
  expect(out[1]).toMatchObject({ title: 'Looking for a Shopify developer', source: 'reddit.com' })
})

test('explains what to do when no feeds are set or all fail', async () => {
  await expect(pickLeads([])).rejects.toThrow('LEAD_FEEDS')
  await expect(pickLeads(['a'], async () => Promise.reject(new Error('HTTP 404')))).rejects.toThrow('Lead feeds failed')
})
