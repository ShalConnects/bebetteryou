/** Heading of the site block; also how the update script spots videos that already have it. */
export const SITE_BLOCK_MARK = 'On BeBetterYou.online'

/** What the site offers, as the closing lines of every YouTube description (plain, so scripts and the dashboard can use it). */
export const siteBlock = (site) =>
  [
    `${SITE_BLOCK_MARK}:`,
    `🖼 Daily quote cards: ${site}/quotes`,
    `✍️ Notes and articles: ${site}/blog`,
    `📚 Books we recommend: ${site}/books`,
    `👕 Tees and mugs with a quote you love: ${site}/shop`,
    `📬 A free quote in your inbox: ${site}`,
    'As an Amazon Associate, BeBetterYou earns from qualifying purchases.',
  ].join('\n')
