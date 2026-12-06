/**
 * @jest-environment node
 */
jest.mock('next/navigation', () => ({ useRouter: () => ({ refresh() {} }) }))
import { renderToString } from 'react-dom/server'
import LearnPanel from '@/components/dashboard/LearnPanel'

const base = { topic: 'History', title: 'Lesson', paragraphs: ['One.', 'Two.'], source: { title: 'A', url: 'u' }, learned: false }

test('renders a quiz lesson, a chrono lesson and the streak', () => {
  const learn = {
    streak: 3,
    perDay: 3,
    today: [
      { ...base, game: { type: 'quiz', questions: [{ q: 'Which?', options: ['x', 'y'], answer: 0 }] } },
      { ...base, title: 'Order', game: { type: 'chrono', events: [{ text: 'Old', year: -50 }, { text: 'New', year: 1900 }] } },
    ],
    earlier: [],
  }
  const html = renderToString(<LearnPanel learn={learn} />)
  for (const t of ['3 days in a row', 'Which?', 'oldest to newest', 'Another one', 'Got it']) expect(html).toContain(t)
})
