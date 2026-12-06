/** Feeds must answer fast; callers skip one that fails. */
export const get = (url, init = {}) => fetch(url, { ...init, signal: AbortSignal.timeout(15000) })

export const tag = (xml, name) =>
  xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))?.[1]?.replace(/<!\[CDATA\[|\]\]>/g, '').trim() || ''

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')

/** RSS 2.0 items as `{ title, link, date, source }` (Google News' " - Source" title suffix dropped). */
export const rssItems = (xml) =>
  xml.split('<item>').slice(1).map((item) => {
    const source = decode(tag(item, 'source'))
    const title = decode(tag(item, 'title'))
    return { title: source ? title.replace(` - ${source}`, '') : title, link: tag(item, 'link'), date: tag(item, 'pubDate'), source }
  })
