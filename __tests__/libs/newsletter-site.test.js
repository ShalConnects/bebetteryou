import { eligibleQuoteSubscriberFilter, siteQuoteSubscriberFilter } from '@/libs/newsletter-quote-batch'

test('site sign-ups skip the 30-day rotation and are due once per UTC day', () => {
  const now = new Date('2026-12-05T14:00:00Z')
  expect(eligibleQuoteSubscriberFilter(now).origin).toEqual({ $ne: 'site' })
  const site = siteQuoteSubscriberFilter(now)
  expect(site.origin).toBe('site')
  expect(site['prefs.quotes']).toBe(true)
  const due = site.$and[1].$or.find((c) => c.lastQuoteEmailedAt?.$lt).lastQuoteEmailedAt.$lt
  expect(due.toISOString()).toBe('2026-12-05T00:00:00.000Z')
})
