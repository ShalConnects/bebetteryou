/**
 * @jest-environment node
 */
import { renderToString } from 'react-dom/server'
import LevelTest from '@/components/dashboard/LevelTest'
import MotivationLab from '@/components/dashboard/MotivationLab'
import { Demo } from '@/components/dashboard/MotivationDemos'
import lab from '@/data/motivation-lab.json'

const escaped = (t) => t.replace(/'/g, '&#x27;')
const fresh = { done: [], streak: 0, today: false }

test('opens on the first lesson of Level 1 with the streak line, tabs and quiz', () => {
  const html = renderToString(<MotivationLab lab={lab} progress={fresh} />)
  for (const t of ['Level 1: Basics', 'Level 2: Everyday use', 'Level 3: Advanced', '1. What psychology is', 'Level test', 'No streak yet', '0 of 24 lessons learned', 'Try it today', 'Got it']) {
    expect(html).toContain(escaped(t))
  }
})

test('opens on the next unlearned lesson and shows streak and done-today', () => {
  const done = lab.levels[0].lessons.map((l) => l.id)
  const html = renderToString(<MotivationLab lab={lab} progress={{ done, streak: 3, today: true }} />)
  for (const t of ['3 days in a row', 'Today is done', '8 of 24 lessons learned', 'Use it on BeBetterYou', 'Self-Determination Theory']) expect(html).toContain(escaped(t))
})

test('every lesson demo renders its prompt', () => {
  for (const l of lab.levels.flatMap((level) => level.lessons)) expect(renderToString(<Demo demo={l.demo} />)).toContain(escaped(l.demo.prompt))
})

test('the level test shows up to 10 questions and the pass mark', () => {
  const html = renderToString(<LevelTest level={lab.levels[0]} passed={false} onPass={() => {}} />)
  expect(html).toContain('10 questions from this level. 70% passes.')
})
