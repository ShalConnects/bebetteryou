/** "Predict my 2036": questions, numbers and copy. The sums live in libs/predict. */
export const YEARS = 10
/** Free minutes in an ordinary day: one jar. */
export const FREE_MINUTES = 300
export const MARBLES = 100
export const HABIT_MAX = 24

const minutes = (value) => ({ value, label: `${value} minutes` })
const hours = (n) => ({ value: n * 60, label: n === 1 ? '1 hour' : `${n} hours` })
const word = (value) => ({ value, label: value[0].toUpperCase() + value.slice(1) })

/** Asked one at a time, in this order. `own` also lets people type an answer. */
export const questions = [
  {
    key: 'phone',
    title: 'How long were you on your phone last night?',
    note: 'If last night was unusual, pick the usual one.',
    choices: [minutes(30), hours(1), hours(2), hours(3), hours(4)],
  },
  {
    key: 'habit',
    title: 'What would you rather be good at?',
    note: 'The thing behind your sofa, covered in dust.',
    choices: ['guitar', 'reading', 'Spanish', 'drawing', 'walking', 'Quran'].map(word),
    own: 'Or type your own',
  },
  {
    key: 'swap',
    title: 'How much of that phone time could you swap?',
    note: 'Pick what you could do on a bad day.',
    choices: [10, 20, 30].map(minutes),
  },
]

/** One line under the homepage hero; it takes itself down after `until`. */
export const predictTeaser = { text: 'What will your 2036 look like?', cta: 'Find out →', until: '2027-02-01T00:00:00Z' }

/** The story behind the page: its `name` in data/fables.json. Its tile shows once the video is live. */
export const predictVideo = 'What If a Machine Already Knew Your Tomorrow?'

export const predictCopy = {
  title: 'Predict my 2036.',
  sub: 'Nobody can predict one day of your life. Ten years of ordinary days is just maths.',
  mine: 'Your 2036',
  friend: 'A friend’s 2036',
  watch: 'Watch the story',
  same: 'If nothing changes',
  rest: 'The rest of your free time',
  note: 'One jar is the free time in an ordinary day: about five hours. The sums assume every day for ten years. You’ll miss some. One marble never changes the jar.',
}
