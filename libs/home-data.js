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

const HOME_BLOG_COUNT = 2

/** Everything the home page shows (live and /preview share it). */
export async function homeData() {
  /** Keep `text` so QuoteCard can offer Print (isPrintableQuote). */
  const pool = (await listQuotes()).map(({ slug, n, src, tags, text, author, theme }) => ({ slug, n, src, tags, text, author, theme }))
  const newest = [...pool].sort((a, b) => b.n - a.n)
  const [moods, rays, trends, books, counts] = await Promise.all([
    listMoodIntents(),
    publicRays(),
    readTrends({ status: 'posted' }),
    appConfig.features.enableBooks ? withBookPrices(sample(listBooks(), 1)) : [],
    subscriberCounts(1).catch(() => ({ active: 0 })),
  ])
  return {
    pool,
    newest,
    moods,
    rays,
    trends,
    posts: appConfig.features.enableBlog ? listPosts().slice(0, HOME_BLOG_COUNT) : [],
    book: books[0],
    printLive: appConfig.features.enablePrintShop,
    printable: newest.find(isPrintableQuote),
    readers: counts.active,
  }
}
