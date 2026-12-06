/**
 * ShalConnects Today → Learn: one short lesson a day from a real Wikipedia article on one of these topics
 * (they take turns), turned into a 2-minute read plus a small game. `searches` seed the article lookup.
 */
export const learn = {
  perDay: 3, // the daily lesson plus up to two "Another one"
  models: { gemini: 'gemini-flash-lite-latest', anthropic: 'claude-haiku-4-5-20251001' },
  topics: [
    { label: 'Marketing', searches: ['advertising campaign', 'marketing history', 'brand', 'slogan', 'consumer psychology'] },
    { label: 'Business', searches: ['company history', 'business model', 'entrepreneur', 'economic history'] },
    { label: 'Science & space', searches: ['astronomy', 'space mission', 'physics', 'biology discovery'] },
    { label: 'History', searches: ['ancient history', 'empire', 'revolution', 'medieval'] },
    { label: 'Islamic history', searches: ['Islamic Golden Age', 'caliphate', 'Muslim scholar', 'Ottoman Empire', 'Mughal Empire'] },
    { label: 'AI', searches: ['artificial intelligence', 'machine learning', 'neural network', 'history of computing'] },
  ],
}
