import { FREE_MINUTES, HABIT_MAX, MARBLES, YEARS, questions } from '@/config/predict'

const totalHours = (minutes) => (minutes * YEARS * 365) / 60
const marblesOf = (minutes) => Math.round((minutes / FREE_MINUTES) * MARBLES)

export const hoursLine = ({ swap, habit }) => `${Math.round(totalHours(swap)).toLocaleString('en-US')} hours of ${habit}`
/** Whole days and nights, in months. */
export const phoneLine = (minutes) => `${Number((totalHours(minutes) / 24 / 30.4).toFixed(1))} months on a phone, day and night`

/** Letters, numbers and spaces only: the text ends up in links and on share cards. */
export const cleanHabit = (text) =>
  String(text || '').replace(/[^\p{Script=Latin}\d '&-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, HABIT_MAX).trim()

/** One marble kind per slot, bottom of the jar first. */
export function jar(phone, chosen = 0) {
  const scroll = marblesOf(phone)
  const full = scroll + marblesOf(chosen)
  return Array.from({ length: MARBLES }, (_, i) => (i < scroll ? 'scroll' : i < full ? 'chosen' : 'rest'))
}

/** Answers from a shared link, or null when any of them isn't one we offer. */
export function readPrediction(params) {
  const offered = (key) => questions.find((q) => q.key === key).choices.find((c) => String(c.value) === params?.[key])?.value
  const answers = { phone: offered('phone'), habit: cleanHabit(params?.habit), swap: offered('swap') }
  return Object.values(answers).every(Boolean) ? answers : null
}

export const resultHref = (answers) => `/predict?${new URLSearchParams(answers)}`
export const cardSrc = (answers, tall) => `/predict/card?${new URLSearchParams({ ...answers, ...(tall ? { tall: 1 } : {}) })}`
export const theoFor = (habit) => `/predict/theo-${/guitar/i.test(habit) ? 'guitar' : 'happy'}.png`
