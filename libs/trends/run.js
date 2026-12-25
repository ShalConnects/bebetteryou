import { revalidatePath } from 'next/cache'
import { trendRules, trends } from '@/config/trends'
import { askJson } from '@/libs/ai'
import { renderQuoteCard } from '@/libs/quote-card.mjs'
import { saveQuoteImage } from '@/libs/quote-assets'
import { postCard } from '@/libs/social'
import { alertTelegram, ensureTelegramWebhook, telegramWebhookSecret } from '@/libs/social/providers/telegram'
import { readTags, tagNames } from '@/libs/tags-store'
import { manageQuotesHref } from '@/libs/dashboard-ops'
import { getSiteUrl } from '@/libs/site-url'
import { readers, sourceOrder } from './sources'
import { readTrends, saveTrend } from './store'
import { cardLabel, trendPath, trendSlug } from './url'

const dayOf = (now) => now.toISOString().slice(0, 10)
const pastPostHour = (date, now) => now >= new Date(`${date}T${String(trends.postHourUtc).padStart(2, '0')}:00:00Z`)

/** The card-shaped object the social posters take. */
export const trendCard = (row) => ({
  slug: `trend-${trendSlug(row)}`,
  /** Corner label wherever the card is redrawn (e.g. the YouTube Short), in place of a card number. */
  n: cardLabel(row),
  text: row.text,
  author: trends.author,
  tags: row.tags,
  src: row.src,
  trend: { topic: row.topic, hashtag: row.hashtag },
})

/** Ask the AI to pick the safest, most uplifting topic and write an original quote for it (or none). */
async function pickAndWrite(list, tags, avoid = '') {
  const blocked = (...parts) => trends.blockedWords.test(parts.join(' '))
  list = list.filter((t) => !blocked(t.topic, t.context) && (!avoid || t.topic.toLowerCase() !== avoid.toLowerCase()))
  if (!list.length) return null
  const lines = list.slice(0, 20).map((t, i) => `${i + 1}. ${t.topic}${t.context ? ` — ${t.context}` : ''}`)
  const out = await askJson({
    models: trends.models,
    system: `You write original, short motivational quotes for a quote-card brand, inspired by what people are talking about today.\n${trendRules}\nNever reuse a famous quote. Reply with JSON only.`,
    prompt: `Today's US trends:\n${lines.join('\n')}\n\nPick the one trend that is safe and gives the best uplifting angle, or none.
Write one quote that clearly belongs to that trend: a reader who saw the news today should get the link at once. Use a concrete image from the trend, a twist or contrast, 8-16 words, plain words. No clichés ("embrace", "journey", "cherish", "joy of the season", "true warmth"), no brand or person names.
Example for Black Friday: "The best things you'll hold this season were never on sale."
Tags: ${tags.join(', ')}
Reply {"pick": number or null, "topic": "short plain name", "hashtag": "the trend itself in CamelCase, at most 16 letters, e.g. BlackFriday", "text": "the quote", "tag": "the tag that fits the quote best"}`,
  })
  return out.pick && out.text && tags.includes(out.tag) && !blocked(out.topic, String(out.hashtag || '').replace(/([a-z])([A-Z])/g, '$1 $2')) ? out : null
}

/**
 * 8 pm run: draft today's trend card from the source whose turn it is, falling back to the next.
 * `force` (dashboard) drafts on a Friday too, and replaces today's draft or skipped card with a different topic.
 */
export async function draftTrend(now = new Date(), { force = false } = {}) {
  const date = dayOf(now)
  if (!force && now.getUTCDay() === trends.skipWeekday) return { skipped: true, reason: 'friday' }
  const [existing] = await readTrends({ date })
  if (existing && (!force || ['approved', 'posted'].includes(existing.status))) return { skipped: true, reason: `already ${existing.status}` }
  const tagRows = await readTags()
  const tags = tagNames(tagRows)
  const tried = []
  for (const source of sourceOrder(date)) {
    let list
    try {
      list = await readers[source]()
    } catch (err) {
      tried.push(`${source}: ${err.message}`)
      continue
    }
    // An AI failure (key, credit) stops here: the next source would hit the same error.
    const pick = await pickAndWrite(list, tags, existing?.topic)
    tried.push(`${source}: ${pick ? 'picked' : 'nothing safe'}`)
    if (!pick) continue
    const hashtag = pick.hashtag.replace(/[^\w]/g, '')
    const image = await renderQuoteCard({ n: cardLabel({ hashtag }), text: pick.text, author: trends.author, tags: [pick.tag] })
    const row = await saveTrend(date, {
      source,
      topic: pick.topic,
      hashtag,
      text: pick.text,
      tags: [pick.tag],
      theme: tagRows.find((t) => t.name === pick.tag)?.theme || '',
      src: await saveQuoteImage(`trend-${date}.jpg`, image),
      status: 'draft',
      error: '',
    })
    await alertDraft(row, image).catch(() => {})
    return { ...row, tried }
  }
  return { skipped: true, reason: 'nothing safe', tried }
}

/** Approve and Skip under the card (taps are handled by /api/webhook/telegram); none until the webhook secret is set. */
const draftButtons = (date) =>
  telegramWebhookSecret()
    ? [[{ text: 'Approve', callback_data: `trend:approve:${date}` }, { text: 'Skip', callback_data: `trend:skip:${date}` }]]
    : undefined

/** Send a draft's card to everyone on the Telegram alert list. */
async function alertDraft(row, image) {
  await ensureTelegramWebhook().catch(() => {})
  return alertTelegram({
    buttons: draftButtons(row.date),
    imageBuffer: image,
    caption: `Trend draft (${row.source}: ${row.topic}, ${getSiteUrl()}${trendPath(row)})\n\n"${row.text}"\n\nApprove by 11 pm: ${getSiteUrl()}${manageQuotesHref({ trend: row.date })}`,
  })
}

/** Dashboard: send today's draft again (e.g. to someone added after 8 pm). */
export async function resendTrendAlert(date) {
  const [row] = await readTrends({ date })
  if (!row) throw new Error('No trend draft for that day')
  const image = Buffer.from(await (await fetch(row.src)).arrayBuffer())
  const sent = await alertDraft(row, image)
  return { sent: sent.filter((r) => r.status === 'fulfilled').length, of: sent.length }
}

/** Post an approved row to every ready network except `trends.skipNetworks`, or only `retry` (the ones that failed), keeping earlier successes. */
async function publish(row, retry) {
  if (retry && !retry.length) throw new Error('Nothing failed to retry')
  const fresh = await postCard(trendCard(row), retry, { skip: trends.skipNetworks })
  const results = [...(row.results || []).filter((r) => r.ok || !retry?.includes(r.id)), ...fresh]
  refreshTrendPages()
  return saveTrend(row.date, {
    results,
    status: results.some((r) => r.ok) ? 'posted' : 'approved',
    error: results.filter((r) => !r.ok).map((r) => `${r.id}: ${r.error}`).join('; '),
  })
}

/** 11 pm run: post today's approved trend card. */
export async function postTrend(now = new Date()) {
  const [row] = await readTrends({ date: dayOf(now), status: 'approved' })
  return row ? publish(row) : { skipped: true }
}

/** Render a row's card image and store it under a fresh name (so caches pick it up). */
const drawTrend = async (row) =>
  saveQuoteImage(`trend-${row.date}-${Date.now()}.jpg`, await renderQuoteCard({ n: cardLabel(row), text: row.text, author: trends.author, tags: row.tags }))

const refreshTrendPages = () => {
  try {
    revalidatePath('/trends', 'layout')
    revalidatePath('/')
  } catch {}
}

/** One-off: redraw every trend card with the current corner rules. */
export async function redrawTrends() {
  const rows = await readTrends()
  for (const row of rows) await saveTrend(row.date, { src: await drawTrend(row) })
  refreshTrendPages()
  return { redrawn: rows.length }
}

/** Dashboard: save an edit, approve or skip. Approving after 11 pm posts at once. */
export async function updateTrend({ date, text, action }, now = new Date()) {
  const [row] = await readTrends({ date })
  if (!row) throw new Error('No trend draft for that day')
  if (action === 'retry') return publish(row, (row.results || []).filter((r) => !r.ok).map((r) => r.id))
  if (row.status === 'posted') throw new Error('Already posted')
  if (date !== dayOf(now)) throw new Error('That trend has passed')
  let patch = { status: { approve: 'approved', skip: 'skipped' }[action] || row.status }
  if (action === 'save' || (text?.trim() && text.trim() !== row.text)) {
    const next = text?.trim() || row.text
    patch = { ...patch, text: next, src: await drawTrend({ ...row, text: next }) }
  }
  const saved = await saveTrend(date, patch)
  return action === 'approve' && pastPostHour(date, now) ? publish(saved) : saved
}
