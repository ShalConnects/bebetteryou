import {
  buildBlogEmail,
  buildBookEmail,
  buildQuoteDigestEmail,
  buildQuoteEmail,
  buildWelcomeEmail,
  discoveryHtml,
  normalizePrefs,
  DEFAULT_NEWSLETTER_PREFS,
} from '@/libs/newsletter-email'
import {
  NEWSLETTER_IMPORT_MAX,
  parseNewsletterImportCsv,
  splitCsvLine,
} from '@/libs/newsletter-import'
import {
  QUOTE_EMAIL_BATCH_SIZE,
  QUOTE_EMAIL_COOLDOWN_DAYS,
  eligibleBlogSubscriberFilter,
  eligibleBookSubscriberFilter,
  eligibleQuoteSubscriberFilter,
  isResendRateLimitError,
  quoteEmailCooldownCutoff,
} from '@/libs/newsletter-quote-batch'

describe('newsletter', () => {
  describe('normalizePrefs', () => {
    it('defaults to quotes, blog, and books on', () => {
      expect(normalizePrefs()).toEqual(DEFAULT_NEWSLETTER_PREFS)
      expect(normalizePrefs({})).toEqual({ quotes: true, blog: true, books: true })
    })

    it('respects explicit false', () => {
      expect(normalizePrefs({ quotes: false, blog: true, books: false })).toEqual({
        quotes: false,
        blog: true,
        books: false,
      })
    })
  })

  describe('parseNewsletterImportCsv', () => {
    it('parses one email per line without a header', () => {
      const { rows, invalid } = parseNewsletterImportCsv('a@ex.com\nb@ex.com\nnot-an-email')
      expect(rows.map((r) => r.email)).toEqual(['a@ex.com', 'b@ex.com'])
      expect(rows[0].prefs).toEqual(DEFAULT_NEWSLETTER_PREFS)
      expect(invalid).toEqual(['not-an-email'])
    })

    it('parses email header and optional prefs', () => {
      const csv = [
        'email,quotes,blog,books',
        'One@Ex.COM,true,false,yes',
        'two@ex.com,0,1,no',
        'one@ex.com,true,true,true',
      ].join('\n')
      const { rows, invalid } = parseNewsletterImportCsv(csv)
      expect(invalid).toEqual([])
      expect(rows).toHaveLength(2)
      expect(rows[0]).toEqual({
        email: 'one@ex.com',
        prefs: { quotes: true, blog: false, books: true },
      })
      expect(rows[1]).toEqual({
        email: 'two@ex.com',
        prefs: { quotes: false, blog: true, books: false },
      })
    })

    it('splits quoted CSV cells', () => {
      expect(splitCsvLine('"a,b",c')).toEqual(['a,b', 'c'])
    })

    it('exports a sane max batch size', () => {
      expect(NEWSLETTER_IMPORT_MAX).toBe(5000)
    })
  })

  describe('quote email batch', () => {
    it('uses 100 / 30-day defaults', () => {
      expect(QUOTE_EMAIL_BATCH_SIZE).toBe(100)
      expect(QUOTE_EMAIL_COOLDOWN_DAYS).toBe(30)
    })

    it('detects Resend rate-limit errors', () => {
      expect(
        isResendRateLimitError(
          'Too many requests. You can only make 10 requests per second.'
        )
      ).toBe(true)
      expect(isResendRateLimitError('Invalid API key')).toBe(false)
    })

    it('cutoff is 30 days before now', () => {
      const now = new Date('2026-09-19T12:00:00.000Z')
      expect(quoteEmailCooldownCutoff(now).toISOString()).toBe('2026-08-20T12:00:00.000Z')
    })

    it('eligible filter excludes recent lastQuoteEmailedAt', () => {
      const now = new Date('2026-09-19T12:00:00.000Z')
      const filter = eligibleQuoteSubscriberFilter(now)
      expect(filter.source).toBe('newsletter')
      expect(filter['prefs.quotes']).toBe(true)
      const cooldownOr = filter.$and[1].$or
      expect(cooldownOr).toEqual(
        expect.arrayContaining([
          { lastQuoteEmailedAt: null },
          { lastQuoteEmailedAt: { $exists: false } },
          { lastQuoteEmailedAt: { $lt: quoteEmailCooldownCutoff(now) } },
        ])
      )
    })

    it('blog and book filters use separate cooldown fields', () => {
      const now = new Date('2026-09-19T12:00:00.000Z')
      const blog = eligibleBlogSubscriberFilter(now)
      const book = eligibleBookSubscriberFilter(now)
      expect(blog['prefs.blog']).toBe(true)
      expect(book['prefs.books']).toBe(true)
      expect(blog.$and[1].$or).toEqual(
        expect.arrayContaining([
          { lastBlogEmailedAt: null },
          { lastBlogEmailedAt: { $exists: false } },
          { lastBlogEmailedAt: { $lt: quoteEmailCooldownCutoff(now) } },
        ])
      )
      expect(book.$and[1].$or).toEqual(
        expect.arrayContaining([
          { lastBookEmailedAt: null },
          { lastBookEmailedAt: { $exists: false } },
          { lastBookEmailedAt: { $lt: quoteEmailCooldownCutoff(now) } },
        ])
      )
    })
  })

  describe('discoveryHtml', () => {
    it('always includes shop and omits empty quote/post/book sections', () => {
      const html = discoveryHtml({})
      expect(html).toContain('/shop')
      expect(html).toContain('Shop tees &amp; mugs')
      expect(html).not.toContain('More cards')
      expect(html).not.toContain('From the blog')
      expect(html).not.toContain('Book pick')
    })

    it('renders a 2x2 quote grid when cards exist', () => {
      const html = discoveryHtml({
        quotes: [
          { n: 1, slug: 'bby-1', src: '/q1.jpg' },
          { n: 2, slug: 'bby-2', src: '/q2.jpg' },
        ],
      })
      expect(html).toContain('More cards')
      expect(html).toContain('/quotes/bby-1')
      expect(html).toContain('/quotes/bby-2')
    })
  })

  describe('email builders', () => {
    const token = 'abc123tokenvaluehere'
    const extras = {
      quotes: [{ n: 10, slug: 'bby-10', src: 'https://cdn.example/q.jpg' }],
      posts: [{ slug: 'hello', title: 'Hello', excerpt: 'Hi there.' }],
      book: { slug: 'atomic-habits', title: 'Atomic Habits', author: 'James Clear', blurb: 'Tiny.' },
    }

    it('builds a welcome email with prefs, chip, brand, and discovery', () => {
      const mail = buildWelcomeEmail({
        token,
        prefs: { quotes: true, blog: true, books: false },
        extras,
      })
      expect(mail.subject).toBe('You’re in — BeBetterYou')
      expect(mail.html).toContain('Quote card roundups when we send them')
      expect(mail.html).toContain('Browse quotes')
      expect(mail.html).toContain('/brand/fav.png')
      expect(mail.html).toContain('subscribed at BeBetterYou')
      expect(mail.html).toContain('instagram.com/be__better__you')
      expect(mail.html).toContain('YouTube')
      expect(mail.html).toContain('/shop')
      expect(mail.html).toContain('fonts.googleapis.com')
      expect(mail.html).toContain('Jost')
      expect(mail.html).toContain('Iceberg')
      expect(mail.html).toContain('/unsubscribe?t=')
    })

    it('builds a quote digest with a 6-card grid', () => {
      const mail = buildQuoteDigestEmail({
        token,
        extras: { posts: extras.posts, book: extras.book },
        quotes: [
          { n: 20, slug: 'bby-20', src: '/q20.jpg', text: 'Be yourself.' },
          { n: 19, slug: 'bby-19', src: '/q19.jpg', text: 'Keep going.' },
        ],
      })
      expect(mail.subject).toContain('#20')
      expect(mail.subject).toContain('#19')
      expect(mail.html).toContain('Latest cards')
      expect(mail.html).toContain('/quotes/bby-20')
      expect(mail.html).toContain('/q20.jpg')
      expect(mail.html).toContain('padding:12px 10px')
      expect(mail.html).not.toContain('Be yourself.')
      expect(mail.html).toContain('/quotes')
      expect(mail.html).toContain('/shop')
      expect(mail.html).toContain('Iceberg')
      expect(mail.html).toContain('Jost')
      expect(mail.html).toContain('instagram.com')
    })

    it('builds a quote email with centered 65% card image and discovery', () => {
      const mail = buildQuoteEmail({
        token,
        extras,
        quote: {
          n: 221,
          slug: 'bby-221',
          text: 'Be better than yesterday.',
          author: 'BeBetterYou',
          src: 'https://example.public.blob.vercel-storage.com/bby221.jpg',
        },
      })
      expect(mail.subject).toContain('#221')
      expect(mail.html).toContain('bby221.jpg')
      expect(mail.html).toContain('width:65%')
      expect(mail.html).toContain('/quotes/bby-221')
      expect(mail.html).toContain('More cards')
      /** Printable card: sells that card (or the shop when printing is off). */
      expect(mail.html).toMatch(/\/print\/bby-221|\/shop/)
    })

    it('builds blog email with summary before CTA then discovery', () => {
      const blog = buildBlogEmail({
        token,
        extras,
        post: {
          slug: 'from-blah-to-blaze',
          title: 'From Blah to Blaze',
          excerpt: 'Start small.',
          description: 'A longer SEO description.',
          blocks: [{ type: 'p', text: 'Opening paragraph about getting unstuck today.' }],
        },
      })
      expect(blog.html).toContain('Start small.')
      expect(blog.html).toContain('A longer SEO description.')
      expect(blog.html).toContain('Opening paragraph about getting unstuck')
      expect(blog.html).toContain('Read the post')
      expect(blog.html).toContain('/shop')
      expect(blog.html).toContain('subscribed at BeBetterYou')
    })

    it('builds book email with blurb and longer description before CTA', () => {
      const book = buildBookEmail({
        token,
        extras: { quotes: [], posts: [], book: null },
        book: {
          slug: 'atomic-habits',
          title: 'Atomic Habits',
          author: 'James Clear',
          asin: '0735211299',
          blurb: 'Tiny changes.',
          description: 'Systems over goals — a longer pitch for the inbox.',
        },
      })
      expect(book.subject).toContain('Atomic Habits')
      expect(book.html).toContain('James Clear')
      expect(book.html).toContain('Tiny changes.')
      expect(book.html).toContain('Systems over goals')
      expect(book.html).toContain('View book')
      expect(book.html).toContain('/books')
      expect(book.html).not.toContain('amazon.com')
      expect(book.html).toContain('/shop')
    })
  })
})
