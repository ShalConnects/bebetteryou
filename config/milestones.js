/** The numbers the Milestones page tracks, each with the steps to celebrate (`ladder`). Values come from `libs/milestones.js`. */
export const milestones = [
  { id: 'yt-views', label: 'YouTube views', ladder: [100, 1000, 10000, 100000, 1000000] },
  { id: 'yt-subs', label: 'YouTube subscribers', ladder: [10, 100, 1000, 10000, 100000] },
  { id: 'yt-videos', label: 'Videos on YouTube', ladder: [10, 50, 100, 250, 500] },
  { id: 'visitors', label: 'Site visitors, in total', ladder: [100, 1000, 10000, 100000] },
  { id: 'readers', label: 'Newsletter readers', ladder: [10, 100, 500, 1000, 5000] },
  { id: 'quotes', label: 'Quotes published', ladder: [100, 250, 500, 1000, 2500] },
]

/** One line for the step just passed (by how many steps are done), and one for before the first. */
export const cheers = [
  'Every big number started as a zero. Keep showing up.',
  'You said you would build this. It is real now.',
  'Look how far one small step a day goes.',
  'People are finding you. Keep making it worth their time.',
  'This is what staying consistent looks like.',
]
