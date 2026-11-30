import { askJson } from '@/libs/ai'
import { themeOptions } from '@/libs/tag-lane'
import { readTags } from '@/libs/tags-store'
import { trends } from '@/config/trends'

/**
 * AI pass over pasted quotes: fixes typos (same wording), names the author only when sure,
 * and picks a tag + fine theme from the catalog. Returns one `{ text, author, tag, theme }` per input.
 */
export async function detectQuotes(texts) {
  const pairs = themeOptions(await readTags())
  const out = await askJson({
    models: trends.models,
    maxTokens: 300 + texts.length * 120,
    system:
      'You tidy motivational quotes for a quote-card site. Fix only spelling, grammar and punctuation typos; never reword. Give the author only if you are sure who said it (a well-known person); otherwise "". Reply with JSON only.',
    prompt: `Tag + theme pairs (pick one pair per quote, the closest in meaning):\n${pairs.map((p) => `${p.tag} | ${p.theme}`).join('\n')}\n\nQuotes:\n${texts.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\nReply {"quotes": [{"i": number, "text": "fixed quote", "author": "", "tag": "", "theme": ""}]}`,
  })
  const byIndex = new Map((out.quotes || []).map((q) => [Number(q.i), q]))
  return texts.map((text, i) => {
    const q = byIndex.get(i + 1) || {}
    const pair = pairs.find((p) => p.tag === q.tag && p.theme === q.theme) || pairs.find((p) => p.tag === q.tag)
    return { text: String(q.text || text).trim(), author: String(q.author || '').trim(), tag: pair?.tag || '', theme: pair?.theme || '' }
  })
}
