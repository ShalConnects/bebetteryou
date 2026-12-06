/** Feeds must answer fast; callers skip one that fails. */
export const get = (url, init = {}) => fetch(url, { ...init, signal: AbortSignal.timeout(15000) })

export const tag = (xml, name) =>
  xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))?.[1]?.replace(/<!\[CDATA\[|\]\]>/g, '').trim() || ''

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')

/** Atom entries (Reddit, Discourse) in the same shape; `source` is the subreddit or category. */
const atomItems = (xml) =>
  xml.split('<entry>').slice(1).map((entry) => ({
    title: decode(tag(entry, 'title')),
    link: entry.match(/<link[^>]*href="([^"]+)"/)?.[1] || '',
    date: tag(entry, 'updated') || tag(entry, 'published'),
    source: decode(entry.match(/<category[^>]*label="([^"]+)"/)?.[1] || ''),
  }))

/** RSS 2.0 items (or Atom entries) as `{ title, link, date, source }` (Google News' " - Source" title suffix dropped). */
export const rssItems = (xml) =>
  xml.includes('<entry>') ? atomItems(xml) : xml.split('<item>').slice(1).map((item) => {
    const source = decode(tag(item, 'source'))
    const title = decode(tag(item, 'title'))
    return { title: source ? title.replace(` - ${source}`, '') : title, link: tag(item, 'link'), date: tag(item, 'pubDate'), source }
  })
