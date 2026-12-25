import fs from 'fs'
import path from 'path'
import { getSiteUrl } from '@/libs/site-url'
import { listIntegrationStatus } from '@/libs/integrations/status'
import { readQuotes } from '@/libs/quotes-store'
import { quoteOneLine } from '@/libs/quote-text'
import { hashtagsForTags } from '@/libs/tag-lane'
import { readTags } from '@/libs/tags-store'
import { retryOnce } from '@/libs/social/retry'
import { postInstagram } from './providers/instagram'
import { postFacebook } from './providers/facebook'
import { postLinkedIn } from './providers/linkedin'
import { postX } from './providers/x'
import { postYouTube } from './providers/youtube'
import { postPinterest } from './providers/pinterest'
import { postThreads } from './providers/threads'
import { postBluesky } from './providers/bluesky'
import { postTelegram } from './providers/telegram'
import { postTiktok } from './providers/tiktok'
import { postTiktokVideo, zernioReady } from './providers/zernio'
import { saveAsset } from '@/libs/asset-store'
import { isThought } from '@/libs/thought'
import { encodeQuoteShort } from '@/libs/social/quote-short'
import { recordPost } from './post-store'

/** A card's Short on TikTok: through Zernio (it needs a public link, so the encoded video is saved first), else our own app. The by-hand test post keeps its own options. */
async function postTiktokCard({ caption, imageBuffer, quote, options }) {
  if (!zernioReady() || options) return postTiktok({ caption, imageBuffer, quote, options })
  const { video } = await encodeQuoteShort(imageBuffer, quote)
  const videoUrl = await saveAsset({ dir: 'tiktok', filename: `${quote.slug}.mp4`, buffer: video, contentType: 'video/mp4' })
  return postTiktokVideo({ caption, videoUrl })
}

const providers = {
  instagram: postInstagram,
  facebook: postFacebook,
  linkedin: postLinkedIn,
  x: postX,
  youtube: postYouTube,
  pinterest: postPinterest,
  threads: postThreads,
  bluesky: postBluesky,
  telegram: postTelegram,
  tiktok: postTiktokCard,
}

/** Env + Integrations store; YouTube probes refresh; Pinterest may be OAuth-connected. */
export async function readyNetworks() {
  const { social } = await listIntegrationStatus()
  return social.map(({ id, label, ready, pending, connectable, reconnect, connectHref, lastError }) => ({
    id,
    label,
    ready: Boolean(ready),
    pending: Boolean(pending),
    connectable: Boolean(connectable),
    reconnect: Boolean(reconnect),
    connectHref: connectHref || null,
    lastError: lastError || '',
  }))
}

/** Trend cards lead with the topic and add its hashtag; others are captioned as usual. */
export async function quoteCaption(quote, networkId) {
  const caption = await cardCaption(quote, networkId)
  return quote.trend ? `Trending today: ${quote.trend.topic}\n\n${caption} #${quote.trend.hashtag}` : caption
}

async function cardCaption(quote, networkId) {
  const body = quoteOneLine(quote.text) || `Quote #${quote.n}`
  const credit = quote.author?.trim()
  const head = credit ? `${body}\n\n— ${credit}` : body
  const tags = hashtagsForTags(quote.tags, await readTags())
  const network = networkId || null

  /** No network → keep legacy caption (quote + site URL + tags). */
  if (!network) {
    const url = quotePageUrl(quote)
    const core = `${head}\n\n${url}`
    return tags ? `${core}\n\n${tags}` : core
  }

  /** Meta + X: no outbound URL — protect reach; soft CTA instead. */
  if (network === 'instagram' || network === 'threads' || network === 'facebook') {
    const core = `${head}\n\n${softCta(quote)}`
    return tags ? `${core}\n\n${tags}` : core
  }

  if (network === 'x') {
    const core = credit ? `${body} — ${credit}` : body
    return tags ? `${core}\n\n${tags}` : core
  }

  if (network === 'linkedin') {
    const core = `${head}\n\n${softCta(quote)}`
    return tags ? `${core}\n\n${tags}` : core
  }

  /** Pinterest / Telegram / YouTube / Bluesky: keep site URL (+ UTM where useful). */
  if (network === 'pinterest' || network === 'telegram' || network === 'youtube') {
    const core = `${head}\n\n${quotePageUrl(quote, network)}`
    return tags ? `${core}\n\n${tags}` : core
  }

  if (network === 'bluesky') {
    return `${head}\n\n${quotePageUrl(quote, 'bluesky')}`
  }

  const url = quotePageUrl(quote, network)
  const core = `${head}\n\n${url}`
  return tags ? `${core}\n\n${tags}` : core
}

const SOFT_CTAS = [
  'Save this for a hard day.',
  'Which line hits you today?',
  'Follow for a daily push.',
  'Share with someone who needs this.',
]

function softCta(quote) {
  const seed = String(quote?.slug || quote?.n || '0')
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h + seed.charCodeAt(i) * (i + 1)) % 997
  return SOFT_CTAS[h % SOFT_CTAS.length]
}

function quotePageUrl(quote, networkId) {
  const base = getSiteUrl()
  const path = quote?.slug ? `${base}/quotes/${quote.slug}` : base
  if (networkId === 'telegram' || networkId === 'youtube' || networkId === 'pinterest' || networkId === 'bluesky') {
    return `${path}?utm_source=${networkId}&utm_medium=social`
  }
  return path
}

function absoluteImageUrl(src) {
  return src.startsWith('http') ? src : `${getSiteUrl()}${src.startsWith('/') ? '' : '/'}${src}`
}

function localImagePath(src) {
  return path.join(process.cwd(), 'public', src.replace(/^\//, ''))
}

/** Post a saved quote to selected networks. Returns [{ id, ok, error? }]. */
export async function postQuote(slug, networkIds, extra) {
  const quote = (await readQuotes()).find((q) => q.slug === slug)
  if (!quote) throw new Error('Quote not found')
  return postCard(quote, networkIds, extra)
}

/** Post any card-shaped `{ slug, text, author, tags, src }` (a quote or a trend card); logs under its slug. */
/** `extra` (manual posts): `manual` (allowed on a network still pending approval), a `caption` override and per-network `options`. `skip`: networks left out. */
export async function postCard(quote, networkIds, extra = {}) {
  const { slug } = quote
  /** Shal's Thoughts stay on the site: only a hand-made post can share one. */
  if (isThought(quote) && !extra.manual) return []

  const statusList = await readyNetworks()
  const status = Object.fromEntries(statusList.map((n) => [n.id, n]))
  const imageUrl = absoluteImageUrl(quote.src)
  const imageBuffer = await resolveQuoteImageBuffer(quote.src)

  /** A network waiting on approval (pending) is skipped quietly unless posted to by hand. */
  const targets = (networkIds?.length ? networkIds : statusList.filter((n) => n.ready).map((n) => n.id)).filter(
    (id) => !extra.skip?.includes(id) && (extra.manual || !status[id]?.pending)
  )

  return Promise.all(
    targets.map(async (id) => {
      const meta = status[id]
      if (!meta) return { id, ok: false, error: 'Unknown network' }
      if (!meta.ready && !extra.manual) return { id, label: meta.label, ok: false, error: 'Not configured' }
      const post = providers[id]
      if (!post) return { id, label: meta.label, ok: false, error: 'Not implemented' }
      try {
        const caption = extra.caption || (await quoteCaption(quote, id))
        const posted = await retryOnce(() => post({ caption, imageUrl, imageBuffer, quote, options: extra.options }))
        const result = {
          id,
          label: meta.label,
          ok: true,
          url: posted?.url || null,
          privacy: posted?.privacy || null,
          channel: posted?.channel || null,
          ...(posted?.thumbnail === false
            ? { thumbnailError: posted.thumbnailError || 'Thumbnail not set' }
            : {}),
        }
        await recordPost(slug, result)
        return result
      } catch (err) {
        const result = { id, label: meta.label, ok: false, error: err.message || 'Failed' }
        await recordPost(slug, result)
        return result
      }
    })
  )
}

/** Encode a Short for dashboard preview (does not upload). */
export async function previewQuoteShort(slug) {
  const quote = (await readQuotes()).find((q) => q.slug === slug)
  if (!quote) throw new Error('Quote not found')
  const imageBuffer = await resolveQuoteImageBuffer(quote.src)
  return encodeQuoteShort(imageBuffer, quote)
}

/** Load a quote card JPEG from local public/ or fetch from its public URL. */
export async function resolveQuoteImageBuffer(src) {
  const local = localImagePath(src)
  if (!src.startsWith('http') && fs.existsSync(local)) return fs.readFileSync(local)
  const url = absoluteImageUrl(src)
  const res = await fetch(url)
  if (!res.ok) throw new Error('Could not fetch quote image for upload')
  return Buffer.from(await res.arrayBuffer())
}
