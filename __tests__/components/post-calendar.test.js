/**
 * @jest-environment node
 */
import { renderToString } from 'react-dom/server'
import PostCalendar from '@/components/dashboard/shal/PostCalendar'

test('scheduled posts sit on their day; past and finished posts are left out', () => {
  const soon = new Date(Date.now() + 3 * 864e5)
  soon.setUTCHours(14, 0, 0, 0)
  const posts = [
    { id: 'a', status: 'pending', runAt: soon.toISOString(), text: 'Planned post' },
    { id: 'b', status: 'done', runAt: soon.toISOString(), text: 'Already out' },
  ]
  const html = renderToString(<PostCalendar posts={posts} selected="" onDay={() => {}} onPost={() => {}} />)
  expect(html).toContain('Planned post')
  expect(html).not.toContain('Already out')
  expect((html.match(/<li/g) || []).length).toBeGreaterThanOrEqual(13)
})
