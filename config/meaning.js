import { aiModels } from './ai'

/** "What it means" notes under each card (card pages, for readers and search). */
export const meaning = {
  models: aiModels,
  /** Cards per AI call, and per daily run (the backlog fills over a few weeks, then only new cards). */
  batch: 20,
  perRun: 40,
  system:
    'You write the short "What it means" note under a motivational quote card. For each quote: 2 or 3 plain sentences, 40-70 words — what it means, then one small way to use it today. Warm, simple English, second person. Do not repeat the quote, add headings or invent facts about the author. Reply only JSON: {"items":[{"id":"<id>","meaning":"<text>"}]}.',
}
