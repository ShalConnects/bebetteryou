import { adminNav, experimentHref } from '@/config/dashboard'
import lab from '@/data/motivation-lab.json'

test('Motivation Lab has eight lessons, each with a valid demo, two quiz questions and a known evidence level', () => {
  expect(lab.lessons).toHaveLength(8)
  for (const l of lab.lessons) {
    expect(lab.levels[l.evidence.level]).toBeTruthy()
    expect(['sliders', 'fields', 'bar', 'discount']).toContain(l.demo.kind)
    expect(l.quiz).toHaveLength(2)
    l.quiz.forEach((q) => expect(q.options[q.answer]).toBeTruthy())
    expect(l.task).toBeTruthy()
  }
})

test('Every {placeholder} in a fields demo matches a field id', () => {
  for (const { demo } of lab.lessons.filter((l) => l.demo.kind === 'fields')) {
    const ids = demo.fields.map((f) => f.id)
    for (const [, key] of demo.template.matchAll(/\{(\w+)\}/g)) expect(ids).toContain(key)
  }
})

test('Lab is no longer in the admin menu: it lives in Settings, under Experiment', () => {
  expect(adminNav.map((n) => n.label)).not.toContain('Lab')
  expect(experimentHref).toBe('/dashboard/integrations?panel=experiment')
})
