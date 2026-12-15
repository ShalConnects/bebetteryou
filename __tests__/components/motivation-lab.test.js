/**
 * @jest-environment node
 */
import { renderToString } from 'react-dom/server'
import MotivationLab from '@/components/dashboard/MotivationLab'
import { Demo } from '@/components/dashboard/MotivationDemos'
import lab from '@/data/motivation-lab.json'

const escaped = (t) => t.replace(/'/g, '&#x27;')

test('renders the lesson tabs and the first lesson in full', () => {
  const html = renderToString(<MotivationLab lab={lab} />)
  for (const t of ['1. Self-Determination Theory', '8. Narrative transportation', 'Evidence:', 'Story', 'Try it', 'Quiz', 'Use it on BeBetterYou', 'which one is weakest', '0 of 8 learned', 'Got it']) {
    expect(html).toContain(escaped(t))
  }
})

test('every lesson demo renders its prompt', () => {
  for (const l of lab.lessons) expect(renderToString(<Demo demo={l.demo} />)).toContain(escaped(l.demo.prompt))
})
