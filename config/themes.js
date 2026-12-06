/**
 * Finer scripture themes, registered under each mood tag's own theme (its lane).
 * A card can pin one; the tag's lane theme stays the fallback.
 */
export const themeLanes = {
  perseverance: ['courage', 'hope'],
  clarity: ['peace', 'patience'],
  growth: ['discipline', 'gratitude'],
  love: ['forgiveness', 'letting-go'],
  'self-worth': ['rest', 'purpose'],
}

/** The 15 themes, each mood lane followed by its finer themes. */
export const allThemes = Object.entries(themeLanes).flatMap(([lane, subs]) => [lane, ...subs])

export const themeLabel = (id) =>
  String(id)
    .replace(/-/g, ' ')
    .replace(/^./, (c) => c.toUpperCase())

/** Theme page intro + guide prompt (a question, then one small thing to do). */
export const themeCopy = {
  perseverance: ['Keep going when it’s hard.', 'What would one more step look like today?', 'Do the smallest next piece, then stop.'],
  courage: ['Act while you’re still afraid.', 'What are you avoiding because it scares you?', 'Take one small step toward it before noon.'],
  hope: ['Things can get better.', 'What’s one thing that went right this week?', 'Write it down and keep the note.'],
  clarity: ['See it plainly, then choose.', 'What do you already know you should do?', 'Write the decision in one sentence.'],
  peace: ['Calm in the middle of it.', 'What can you let be today?', 'Take three slow breaths before your next task.'],
  patience: ['Wait well.', 'Where are you rushing something that needs time?', 'Pause before you reply to anyone today.'],
  growth: ['Better than yesterday.', 'What did a mistake teach you recently?', 'Practise one skill for ten minutes.'],
  discipline: ['Small promises, kept.', 'Which habit would change the most if you kept it?', 'Do it today, at the same time you’ll do it tomorrow.'],
  gratitude: ['Notice what you already have.', 'Who made your week easier?', 'Tell them, in one message.'],
  love: ['Care, out loud.', 'Who needs to hear from you?', 'Reach out without a reason.'],
  forgiveness: ['Put the weight down.', 'What are you still carrying from someone else?', 'Write what you’d say, then let the page keep it.'],
  'letting-go': ['Open your hands.', 'What are you holding that isn’t yours to hold?', 'Clear one thing you’ve been keeping “just in case”.'],
  'self-worth': ['You’re enough as you are.', 'What would you say to a friend in your place?', 'Say it to yourself.'],
  rest: ['Rest is part of the work.', 'When did you last stop without guilt?', 'Take a real break today — no phone.'],
  purpose: ['Why you do what you do.', 'What would you do even if no one noticed?', 'Spend twenty minutes on it today.'],
}

/** Live theme page ("quotes about courage"). */
export const themeHref = (id) => `/themes/${id}`
