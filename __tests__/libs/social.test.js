jest.mock('@/libs/quotes-store', () => ({
  readQuotes: jest.fn(async () => []),
}))
jest.mock('@/libs/tags-store', () => ({
  readTags: jest.fn(async () => []),
}))
jest.mock('@/libs/social/youtube-store', () => ({
  readYoutubeRefreshToken: jest.fn(async () => ''),
  resolveYoutubeRefreshToken: jest.fn(async () => ''),
  probeYoutubeRefreshToken: jest.fn(async () => false),
  saveYoutubeRefreshToken: jest.fn(),
}))

import { oauth1Header, hasXKeys } from '@/libs/social/oauth'
import { networkStatus } from '@/config/social'
import { quoteCaption } from '@/libs/social'
import { hasYoutubeKeys, youtubeDescription, youtubeTitle } from '@/libs/social/providers/youtube'
import {
  coverRect,
  letterboxRect,
  listShortBeds,
  pickShortBed,
  quoteHook,
  quotePhrases,
  shortBeats,
  shortTransitions,
} from '@/libs/social/quote-short'
import {
  clipPinText,
  hasPinterestKeys,
  pinterestApiBase,
  pinterestTitle,
} from '@/libs/social/providers/pinterest'
import { clipThreadsText, hasThreadsKeys } from '@/libs/social/providers/threads'
import { blueskyCaption, clipBlueskyText, hasBlueskyKeys, linkFacets } from '@/libs/social/providers/bluesky'
import { clipTelegramCaption, hasTelegramKeys } from '@/libs/social/providers/telegram'
import { requestOrigin, youtubeRedirectUri } from '@/libs/social/youtube-oauth'
import { alreadyPosted, defaultSelected, manualPostResults, mergePostRecord, networksNeedingPost } from '@/libs/social/post-log'

describe('social', () => {
  it('builds quote caption with link', async () => {
    const caption = await quoteCaption({
      n: 1,
      slug: 'bby-1',
      text: 'Line one\nLine two',
      author: 'Author',
    })
    expect(caption).toContain('Line one Line two')
    expect(caption).toContain('— Author')
    expect(caption).toContain('/quotes/bby-1')
  })

  it('omits site URL on Instagram and adds a soft CTA', async () => {
    const caption = await quoteCaption(
      { n: 1, slug: 'bby-1', text: 'Keep going.', author: 'Author' },
      'instagram'
    )
    expect(caption).toContain('Keep going.')
    expect(caption).not.toContain('/quotes/')
    expect(caption).toMatch(/Save this|Which line|Follow for|Share with/)
  })

  it('keeps tracked site URL on Telegram', async () => {
    const caption = await quoteCaption({ n: 1, slug: 'bby-1', text: 'Keep going.' }, 'telegram')
    expect(caption).toContain('/quotes/bby-1')
    expect(caption).toContain('utm_source=telegram')
  })

  it('omits site URL on X', async () => {
    const caption = await quoteCaption({ n: 1, slug: 'bby-1', text: 'Keep going.' }, 'x')
    expect(caption).toContain('Keep going.')
    expect(caption).not.toContain('http')
  })

  it('oauth1 header includes signature', () => {
    const keys = {
      consumerKey: 'ck',
      consumerSecret: 'cs',
      token: 'tk',
      tokenSecret: 'ts',
    }
    expect(hasXKeys(keys)).toBe(true)
    expect(oauth1Header('POST', 'https://api.twitter.com/2/tweets', {}, keys)).toMatch(
      /oauth_signature=/
    )
  })

  it('detects missing X keys', () => {
    expect(hasXKeys({ consumerKey: 'a', consumerSecret: '', token: 'c', tokenSecret: 'd' })).toBe(false)
  })

  it('marks X pending when X_PENDING is set', () => {
    const prev = process.env.X_PENDING
    process.env.X_PENDING = 'true'
    process.env.X_API_KEY = 'k'
    process.env.X_API_SECRET = 's'
    process.env.X_ACCESS_TOKEN = 't'
    process.env.X_ACCESS_SECRET = 'ts'
    expect(networkStatus().find((n) => n.id === 'x')).toMatchObject({
      ready: false,
      pending: true,
    })
    if (prev === undefined) delete process.env.X_PENDING
    else process.env.X_PENDING = prev
  })

  it('detects missing YouTube keys', () => {
    expect(hasYoutubeKeys({ clientId: 'id', clientSecret: 'secret', refreshToken: '' })).toBe(false)
    expect(hasYoutubeKeys({ clientId: 'id', clientSecret: 'secret', refreshToken: 'rt' })).toBe(true)
  })

  it('detects missing Pinterest keys', () => {
    expect(hasPinterestKeys({ token: 't', boardId: '' })).toBe(false)
    expect(hasPinterestKeys({ token: 't', boardId: '123' })).toBe(true)
  })

  it('detects missing Threads keys', () => {
    expect(hasThreadsKeys({ token: 't', userId: '' })).toBe(false)
    expect(hasThreadsKeys({ token: 't', userId: '123' })).toBe(true)
  })

  it('clips Threads captions to 500 chars', () => {
    expect(clipThreadsText('Keep going.')).toBe('Keep going.')
    expect(clipThreadsText('x'.repeat(520)).length).toBe(500)
  })

  it('detects missing Bluesky keys', () => {
    expect(hasBlueskyKeys({ handle: 'a.bsky.social', password: '' })).toBe(false)
    expect(hasBlueskyKeys({ handle: 'a.bsky.social', password: 'xxxx-xxxx' })).toBe(true)
  })

  it('detects missing Telegram keys', () => {
    expect(hasTelegramKeys({ token: 't', chatId: '' })).toBe(false)
    expect(hasTelegramKeys({ token: 't', chatId: '@channel' })).toBe(true)
  })

  it('clips Telegram captions to 1024 chars', () => {
    expect(clipTelegramCaption('Keep going.')).toBe('Keep going.')
    expect(clipTelegramCaption('x'.repeat(1100)).length).toBe(1024)
  })

  it('keeps Bluesky captions under 300 graphemes with a clickable link', () => {
    const text = blueskyCaption(
      { n: 1, slug: 'bby-1', text: 'Keep going.', author: 'Author' },
      'https://www.bebetteryou.online'
    )
    expect(text).toContain('Keep going.')
    expect(text).toContain('https://www.bebetteryou.online/quotes/bby-1')
    expect([...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(text)].length).toBeLessThanOrEqual(
      300
    )
    expect(clipBlueskyText('x'.repeat(320)).length).toBe(300)
    expect(linkFacets(text)[0].features[0].uri).toBe('https://www.bebetteryou.online/quotes/bby-1')
  })

  it('uses sandbox API when PINTEREST_SANDBOX is set', () => {
    process.env.PINTEREST_SANDBOX = 'true'
    expect(pinterestApiBase()).toBe('https://api-sandbox.pinterest.com')
    delete process.env.PINTEREST_SANDBOX
    expect(pinterestApiBase()).toBe('https://api.pinterest.com')
  })

  it('clips Pinterest title to 100 chars', () => {
    expect(pinterestTitle({ n: 3, text: 'Keep going.' })).toBe('Keep going.')
    expect(clipPinText('x'.repeat(120), 100).length).toBe(100)
  })

  it('builds a Shorts title from the opening punch with a seeded pattern', () => {
    const plain = youtubeTitle({ n: 3, text: 'Keep going.' })
    expect(plain).toContain('Keep going')
    expect(plain.length).toBeLessThanOrEqual(100)
    const multi = youtubeTitle({ slug: 'bby-1', text: 'Be yourself,\nWorld will\nADJUST.' })
    expect(multi).toContain('Be yourself')
    expect(multi.length).toBeLessThanOrEqual(100)
    const clipped = youtubeTitle({ text: 'x'.repeat(120) })
    expect(clipped.length).toBeLessThanOrEqual(100)
  })

  it('appends #Shorts to the YouTube description', () => {
    const plain = youtubeDescription({ text: 'Keep going.' }, 'Keep going.\nhttps://example.com')
    expect(plain.startsWith('Keep going.\nhttps://example.com\n\nOn BeBetterYou.online:')).toBe(true)
    expect(plain.endsWith('\n\n#Shorts')).toBe(true)
    // A caption that already has #Shorts isn't tagged twice.
    expect(youtubeDescription({ text: 'Keep going.' }, 'Keep going. #Shorts').match(/#shorts/gi)).toHaveLength(1)
  })

  it('uses fade-through-black only when the Short layout changes', () => {
    expect(shortTransitions([8], 1)).toEqual([])
    expect(shortTransitions([3.95, 2.2], 1).map((x) => x.type)).toEqual(['fadeblack'])
    expect(shortTransitions([1.85, 1.15, 3.95, 2.2], 3).map((x) => x.type)).toEqual([
      'fadeblack',
      'fade',
      'fadeblack',
    ])
    expect(shortTransitions([1.85, 1.15, 3.95, 2.2], 3)[1].d).toBe(0.15)
    expect(shortTransitions([0.85, 1.85, 1.15, 3.95, 1.4], 3, undefined, { series: true }).map((x) => x.type)).toEqual([
      'fadeblack',
      'fadeblack',
      'fade',
      'fadeblack',
    ])
  })

  it('letterboxes the 600×750 card on a 9:16 Short', () => {
    const box = letterboxRect(600, 750, 1080, 1920)
    expect(box.w).toBe(1080)
    expect(box.h).toBe(1350)
    expect(box.x).toBe(0)
    expect(box.y).toBe(285)
  })

  it('cover-crops the 600×750 card to fill a 9:16 Short', () => {
    const box = coverRect(600, 750, 1080, 1920)
    expect(box.h).toBe(1920)
    expect(box.w).toBeGreaterThan(1080)
    expect(box.y).toBe(0)
    expect(box.x).toBeLessThan(0)
  })

  it('splits Short beats from line breaks, clauses, then word groups', () => {
    expect(quoteHook('Be yourself,\nWorld will\nADJUST.')).toBe('Be yourself,')
    expect(quoteHook('Keep going.')).toBe('Keep going.')
    expect(quotePhrases('Be yourself,\nWorld will\nADJUST.')).toEqual(['Be yourself,', 'World will', 'ADJUST.'])
    expect(quotePhrases('Be yourself, world will adjust.')).toEqual(['Be yourself,', 'world will adjust.'])
    expect(quotePhrases('Keep going.')).toEqual(['Keep going.'])
    expect(quotePhrases('one two three four five six seven eight')).toEqual([
      'one two three four',
      'five six seven eight',
    ])
    const beats = shortBeats('Be yourself,\nWorld will\nADJUST.')
    expect(beats).toHaveLength(3)
    expect(beats[0].text).toBe('Be yourself,')
    expect(beats[0].reveal).toBeUndefined()
    expect(beats[1].text).toBe('Be yourself,\nWorld will\nADJUST.')
    expect(beats.map((b) => b.reveal)).toEqual([undefined, 2, 3])
    expect(beats[0].seconds).toBeGreaterThan(beats[1].seconds)
    expect(beats[2].seconds).toBeGreaterThan(beats[1].seconds)
  })

  it('rotates Shorts beds from assets/shorts', () => {
    const beds = listShortBeds()
    expect(pickShortBed(() => 0)).toBe(beds[0] || '')
    if (!beds.length) return
    expect(beds.every((file) => file.endsWith('.mp3'))).toBe(true)
    expect(pickShortBed(() => 0.999)).toBe(beds[beds.length - 1])
    expect(pickShortBed(() => 0, ['Love'])).toBe(pickShortBed(() => 0.999, ['Love']))
    expect(pickShortBed(() => 0, [], 'bby-1')).toBe(pickShortBed(() => 0.999, [], 'bby-1'))
  })

  it('builds the live-site YouTube callback URL from the request host', () => {
    const req = {
      headers: new Headers({
        'x-forwarded-host': 'www.bebetteryou.online',
        'x-forwarded-proto': 'https',
      }),
    }
    expect(youtubeRedirectUri(requestOrigin(req))).toBe(
      'https://www.bebetteryou.online/api/social/youtube/callback'
    )
  })

  it('encodes a vertical mp4 from a quote JPEG', async () => {
    const fs = require('fs')
    const { encodeQuoteShort } = require('@/libs/social/quote-short')
    const jpg = fs.readFileSync('public/quotes/bby1.jpg')
    const { video: mp4, poster } = await encodeQuoteShort(jpg)
    expect(mp4.slice(4, 8).toString()).toBe('ftyp')
    expect(mp4.length).toBeGreaterThan(10_000)
    expect(mp4.includes(Buffer.from('mp4a'))).toBe(true)
    expect(poster?.length).toBeGreaterThan(1_000)
  }, 45_000)

  it('encodes a kinetic Short from quote text', async () => {
    const { encodeQuoteShort } = require('@/libs/social/quote-short')
    const { video: mp4, poster } = await encodeQuoteShort(null, {
      n: 8,
      text: 'Be yourself,\nWorld will\nADJUST.',
      author: '',
    })
    expect(mp4.slice(4, 8).toString()).toBe('ftyp')
    expect(mp4.length).toBeGreaterThan(10_000)
    expect(mp4.includes(Buffer.from('mp4a'))).toBe(true)
    expect(poster?.length).toBeGreaterThan(1_000)
  }, 45_000)

  it('leaves already-posted networks unchecked', () => {
    const networks = [
      { id: 'instagram', ready: true },
      { id: 'bluesky', ready: true },
      { id: 'threads', ready: false },
      { id: 'x', ready: false, pending: true },
    ]
    const posts = { instagram: { ok: true, url: 'https://instagram.com/p/1' } }
    expect(defaultSelected(networks, posts)).toEqual(['bluesky', 'x'])
    expect(alreadyPosted(['instagram', 'bluesky'], posts)).toEqual(['instagram'])
  })

  it('builds manual mark-posted results without calling providers', () => {
    const rows = manualPostResults('bby-3', ['x', 'linkedin'], { x: 'X', linkedin: 'LinkedIn' })
    expect(rows).toEqual([
      { id: 'x', label: 'X', slug: 'bby-3', ok: true, manual: true, url: null, error: '' },
      {
        id: 'linkedin',
        label: 'LinkedIn',
        slug: 'bby-3',
        ok: true,
        manual: true,
        url: null,
        error: '',
      },
    ])
    const saved = mergePostRecord(null, rows[0])
    expect(saved).toMatchObject({ network: 'x', ok: true, manual: true })
    const viaApi = mergePostRecord(saved, { slug: 'bby-3', id: 'x', ok: true, url: 'https://x.com/1' })
    expect(viaApi.manual).toBe(false)
    expect(viaApi.url).toBe('https://x.com/1')
  })

  it('skips networks already posted when scheduling cron runs', () => {
    expect(
      networksNeedingPost(['instagram', 'threads', 'youtube'], {
        instagram: { ok: true },
        threads: { ok: false },
      })
    ).toEqual(['threads', 'youtube'])
    expect(networksNeedingPost(['instagram'], { instagram: { ok: true } })).toEqual([])
  })

  it('keeps the last success URL when a later post fails', () => {
    const prev = mergePostRecord(null, {
      slug: 'bby-1',
      id: 'bluesky',
      ok: true,
      url: 'https://bsky.app/profile/x/post/1',
    })
    const failed = mergePostRecord(prev, { slug: 'bby-1', id: 'bluesky', ok: false, error: 'timeout' })
    expect(failed.ok).toBe(false)
    expect(failed.error).toBe('timeout')
    expect(failed.url).toBe('https://bsky.app/profile/x/post/1')
  })

  it('persists YouTube thumbnailError on successful posts', () => {
    const row = mergePostRecord(null, {
      slug: 'bby-8',
      id: 'youtube',
      ok: true,
      url: 'https://www.youtube.com/watch?v=1',
      thumbnailError: 'channel not verified',
    })
    expect(row.thumbnailError).toBe('channel not verified')
    const cleared = mergePostRecord(row, {
      slug: 'bby-8',
      id: 'youtube',
      ok: true,
      url: 'https://www.youtube.com/watch?v=2',
    })
    expect(cleared.thumbnailError).toBe('')
  })
})
