import { labIds, labReminder, nextLab } from '@/libs/lab-plan'

const levels = [
  { id: 'a', title: 'Basics', lessons: [{ id: 'one', title: 'One' }, { id: 'two', title: 'Two' }] },
  { id: 'b', title: 'Everyday', lessons: [{ id: 'three', title: 'Three' }] },
]

test('labIds holds every lesson and each level test', () => {
  expect([...labIds(levels)].sort()).toEqual(['one', 'test:a', 'test:b', 'three', 'two'])
})

test('nextLab is the first lesson not learned, in level order, then null', () => {
  expect(nextLab(levels, []).lesson.id).toBe('one')
  expect(nextLab(levels, ['one', 'three']).lesson.id).toBe('two')
  expect(nextLab(levels, ['one', 'two']).level.id).toBe('b')
  expect(nextLab(levels, ['one', 'two', 'three'])).toBeNull()
})

test('The reminder names the next lesson and the streak, and is silent once today is done or the path is finished', () => {
  expect(labReminder(levels, { done: ['one'], streak: 4, today: false })).toBe('🧠 Lab: "Two" (Basics) is waiting, keep your 4-day streak')
  expect(labReminder(levels, { done: [], streak: 0, today: false })).toBe('🧠 Lab: "One" (Basics) is waiting')
  expect(labReminder(levels, { done: ['one'], streak: 4, today: true })).toBe('')
  expect(labReminder(levels, { done: ['one', 'two', 'three'], streak: 9, today: false })).toBe('')
})
