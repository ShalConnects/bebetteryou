import { appConfig } from '@/config/app'
import { listPosts } from '@/libs/blog'
import { withBookPrices } from '@/libs/book-prices'
import { listBooks } from '@/libs/books'
import { listMoodIntents, listQuotes } from '@/libs/content'
import { isPrintableQuote } from '@/libs/quote-text'
import { publicRays } from '@/libs/ray/public'
import { subscriberCounts } from '@/libs/newsletter'
import { sample } from '@/libs/sample'
import { readTrends } from '@/libs/trends/store'
import { listVideos } from '@/libs/videos'

const HOME_BLOG_COUNT = 2

/** Everything the home page shows (live and /preview share it). */
/** "2,500+" from 2,581 active readers; empty under 100. */
export const readersLabel = (n) => (n >= 100 ? `${(Math.floor(n / 100) * 100).toLocaleString('en-US')}+` : '')

/** Active newsletter readers (0 if the count can't be read). */
export const readerCount = async () => (await subscriberCounts(1).catch(() => ({ active: 0 }))).active

export async function homeData() {
  /** Keep `text` so QuoteCard can offer Print (isPrintableQuote). */
  const pool = (await listQuotes()).map(({ slug, n, src, tags, text, author, theme }) => ({ slug, n, src, tags, text, author, theme }))
  const newest = [...pool].sort((a, b) => b.n - a.n)
  const [moods, rays, trends, videos, books, counts] = await Promise.all([
    listMoodIntents(),
    publicRays(),
    readTrends({ status: 'posted' }),
    listVideos('video'),
    appConfig.features.enableBooks ? withBookPrices(sample(listBooks(), 1)) : [],
    readerCount(),
  ])
  return {
    pool,
    newest,
    moods,
    rays,
    trends,
    videos,
    posts: appConfig.features.enableBlog ? listPosts().slice(0, HOME_BLOG_COUNT) : [],
    book: books[0],
    printLive: appConfig.features.enablePrintShop,
    printable: newest.find(isPrintableQuote),
    readers: counts,
  }
}
