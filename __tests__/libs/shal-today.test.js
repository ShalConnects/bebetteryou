jest.mock('@/libs/mongo', () => ({ connectDB: jest.fn() }))
jest.mock('@/models/ShalDay', () => ({}))

import { pickNews, weekCounts } from '@/libs/shal-today'
import { rssItems } from '@/libs/rss'

const rss = (...items) =>
  items.map(([title, date, source = '']) => `<item><title><![CDATA[${title}]]></title><link>https://x/${title}</link><pubDate>${date}</pubDate>${source ? `<source url="https://s">${source}</source>` : ''}</item>`).join('')

test('rssItems reads CDATA, entities and drops the Google News source suffix', () => {
  expect(rssItems(rss(['A &amp; B - Reuters', 'Fri, 04 Dec 2026 10:00:00 GMT', 'Reuters']))).toEqual([
    { title: 'A & B', link: 'https://x/A &amp; B - Reuters', date: 'Fri, 04 Dec 2026 10:00:00 GMT', source: 'Reuters' },
  ])
})

test('pickNews: newest first, capped per topic, no repeats across topics, dead feeds skipped', async () => {
  const feed = rss(['Old', 'Thu, 03 Dec 2026 10:00:00 GMT'], ['New', 'Sat, 05 Dec 2026 10:00:00 GMT'], ['Mid', 'Fri, 04 Dec 2026 10:00:00 GMT'], ['Oldest', 'Wed, 02 Dec 2026 10:00:00 GMT'])
  const topics = await pickNews((url) => (url.includes('bbc') ? Promise.reject(new Error('down')) : Promise.resolve(feed)))
  expect(topics[0].items.map((i) => i.title)).toEqual(['New', 'Mid', 'Old'])
  expect(topics[1].items.map((i) => i.title)).toEqual(['Oldest'])
})

test('weekCounts groups check-ins into Saturday-start weeks', () => {
  // 2026-12-05 is a Saturday.
  expect(weekCounts(['2026-12-05', '2026-12-04', '2026-12-01', '2026-11-28', '2026-11-20'], '2026-12-05')).toEqual([1, 3, 0, 1])
  expect(weekCounts(['2026-12-05'], '2026-12-11', 1)).toEqual([1])
})
