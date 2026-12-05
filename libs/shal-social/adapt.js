/** One post in, a version per network out. Free rules, no AI — the dashboard shows each result for editing. */
export const SEP = '\n---\n'

const URL_RE = /https?:\/\/\S+/g
const TAG = /#[\p{L}\p{N}_]+/gu

/** Keeps the first `max` hashtags; extras on a hashtag-only line go, extras inside a sentence lose the "#". */
function capTags(text, max) {
  let left = max
  return text
    .split('\n')
    .map((line) => {
      const only = !line.replace(TAG, '').trim()
      return line.replace(TAG, (t) => (left-- > 0 ? t : only ? '' : t.slice(1))).replace(/ {2,}/g, ' ').trimEnd()
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Pieces of at most `max` characters, cut at a sentence end when there is one near the limit. */
export function chunk(text, max) {
  const out = []
  let rest = text.trim()
  while (rest.length > max) {
    const cut = rest.slice(0, max)
    const stop = Math.max(...['. ', '? ', '! ', '\n'].map((s) => cut.lastIndexOf(s)))
    const end = stop > max * 0.4 ? stop + 1 : cut.lastIndexOf(' ') > 0 ? cut.lastIndexOf(' ') : max
    out.push(rest.slice(0, end).trim())
    rest = rest.slice(end).trim()
  }
  return rest ? [...out, rest] : out
}

/** LinkedIn favours short paragraphs: one blank line between lines, or two sentences a paragraph if it is one block. */
function paragraphs(text) {
  if (text.includes('\n')) return text.replace(/\n+/g, '\n\n')
  if (text.length < 240) return text
  const sentences = (text.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || [text]).map((s) => s.trim())
  return Array.from({ length: Math.ceil(sentences.length / 2) }, (_, i) => sentences.slice(i * 2, i * 2 + 2).join(' ')).join('\n\n')
}

/** A single post, or a numbered thread, with the link as the last reply. */
function thread(text, links) {
  const parts = text.length <= 280 ? [text] : chunk(text, 268)
  const numbered = parts.length > 1 ? parts.map((p, i) => `${p} (${i + 1}/${parts.length})`) : parts
  return links.length ? [...numbered, links.join('\n')] : numbered
}

/** Facebook rewards comments: end on a question, ahead of any trailing hashtags. */
function withQuestion(text) {
  if (text.includes('?')) return text
  return text.replace(/\s*((?:#[\p{L}\p{N}_]+\s*)*)$/u, (_, tags) => `\n\nWhat do you think?${tags ? `\n\n${tags.trim()}` : ''}`)
}

/**
 * `{ linkedin: { text, comment }, x: { text }, facebook: { text, comment } }`.
 * Links go in a comment or reply, not the post, unless `linkInPost` keeps them in the text (more clicks, less reach).
 */
export function adapt(raw, { linkInPost = false } = {}) {
  const links = linkInPost ? [] : String(raw || '').match(URL_RE) || []
  const body = (linkInPost ? String(raw || '') : String(raw || '').replace(URL_RE, ''))
    .replace(/[ \t]+\n/g, '\n')
    .replace(/ {2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  const comment = links.join('\n')
  return {
    linkedin: { text: paragraphs(capTags(body, 5)), comment },
    x: { text: thread(capTags(body, 2), links).join(SEP) },
    facebook: { text: withQuestion(capTags(body, 3)), comment },
  }
}
