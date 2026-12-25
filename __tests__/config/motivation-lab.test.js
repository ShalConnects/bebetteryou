import lab from '@/data/motivation-lab.json'

const lessons = lab.levels.flatMap((level) => level.lessons)

test('Lab has levels from basics up, each with lessons, a blurb and a task title', () => {
  expect(lab.levels.map((l) => l.id)).toEqual(['basics', 'everyday', 'advanced'])
  for (const level of lab.levels) {
    expect(level.lessons.length).toBeGreaterThanOrEqual(8)
    expect(level.blurb && level.taskTitle).toBeTruthy()
  }
})

test('Every lesson has a unique id, a valid demo, two quiz questions and a known evidence level', () => {
  expect(new Set(lessons.map((l) => l.id)).size).toBe(lessons.length)
  for (const l of lessons) {
    expect(lab.evidence[l.evidence.level]).toBeTruthy()
    expect(['sliders', 'fields', 'bar', 'discount', 'guess']).toContain(l.demo.kind)
    expect(l.quiz).toHaveLength(2)
    l.quiz.forEach((q) => expect(q.options[q.answer]).toBeTruthy())
    expect(l.task).toBeTruthy()
  }
})

test('Every {placeholder} in a fields demo matches a field id, and a guess answer sits inside its range', () => {
  for (const { demo } of lessons.filter((l) => l.demo.kind === 'fields')) {
    const ids = demo.fields.map((f) => f.id)
    for (const [, key] of demo.template.matchAll(/\{(\w+)\}/g)) expect(ids).toContain(key)
  }
  for (const { demo } of lessons.filter((l) => l.demo.kind === 'guess')) {
    expect(demo.answer).toBeGreaterThanOrEqual(demo.min)
    expect(demo.answer).toBeLessThanOrEqual(demo.max)
  }
})

test.each([0, 2])('Level %i: correct answers are spread across positions, not parked on one', (n) => {
  const spots = lab.levels[n].lessons.flatMap((l) => l.quiz.map((q) => q.answer))
  expect(Math.max(...[0, 1, 2, 3].map((i) => spots.filter((s) => s === i).length))).toBeLessThanOrEqual(spots.length / 2)
})
