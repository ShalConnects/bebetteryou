/** Hostnames from SITE_URL for next/image (build-time). */
function siteImageHosts() {
  const raw = process.env.SITE_URL || process.env.NEXTAUTH_URL
  if (!raw) return []
  try {
    const { hostname, protocol } = new URL(raw)
    if (!hostname || hostname === 'localhost') return []
    const p = protocol.replace(':', '')
    return hostname.startsWith('www.')
      ? [{ protocol: p, hostname }]
      : [
          { protocol: p, hostname },
          { protocol: p, hostname: `www.${hostname}` },
        ]
  } catch {
    return []
  }
}

/** Files quote/print renderers need (fonts + card layers + brand mark). */
const renderAssets = [
  './assets/fonts/**/*',
  './assets/quote-card/**/*',
  './public/brand/**/*',
]

/** ffmpeg binary + card assets + optional Shorts bed. */
const shortEncode = [...renderAssets, './node_modules/ffmpeg-static/**/*', './assets/shorts/**/*']

/** Static media — CDN only; keep out of every serverless bundle. */
const staticMedia = [
  './public/quotes/**/*',
  './public/books/**/*',
  './public/blog/**/*',
  './public/apps/**/*',
  './public/print/**/*',
  './public/print-products/**/*',
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  staticPageGenerationTimeout: 180,
  /** Old admin URLs, kept for bookmarks. */
  async redirects() {
    return [
      ['/dashboard/schedules', '/dashboard/quotes?section=schedules'],
      ['/dashboard/quotes/new', '/dashboard/quotes?section=new'],
      ['/dashboard/scripture', '/dashboard/tags?section=scripture'],
      // Ideas and Lab moved into Settings → Experiment (redirects here cost no function; Hobby allows 12).
      ['/dashboard/ideas', '/dashboard/integrations?panel=experiment'],
      ['/dashboard/motivation', '/dashboard/integrations?panel=experiment'],
      // Short address for videos and bios to point at.
      ['/challenge', '/blog/30-day-better-challenge'],
      // Folded API paths (Hobby function limit) — bookmarks / old clients.
      ['/api/cron/newsletter', '/api/cron/social?emailOnly=1'],
      ['/api/social/preview', '/api/social/post?preview=1'],
      ['/api/quotes/week-review', '/api/social/post?week=1&dry=1'],
      ['/api/integrations', '/api/social/post?integrations=1'],
      ['/api/newsletter/test-welcome', '/api/newsletter/notify'],
    ].map(([source, destination]) => ({ source, destination, permanent: false }))
  },
  serverExternalPackages: ['@napi-rs/canvas', '@napi-rs/canvas-win32-x64-msvc', 'ffmpeg-static'],
  outputFileTracingIncludes: {
    '/api/quotes/**': renderAssets,
    '/api/print/**': ['./assets/fonts/**/*'],
    '/predict/card': ['./assets/fonts/**/*', './public/predict/**/*'],
    // ffmpeg Short encode — only the two Hobby bundles that need it.
    '/api/social/post': shortEncode,
    '/api/cron/social': shortEncode,
    '/sitemap.xml': ['./data/quotes.json', './data/blog/**/*'],
    // Posts dated ahead are read when their day comes, not only at build time.
    '/blog/**': ['./data/blog/**/*'],
  },
  outputFileTracingExcludes: {
    '/**': staticMedia,
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals = [
        ...(Array.isArray(config.externals) ? config.externals : config.externals ? [config.externals] : []),
        ({ request }, callback) => {
          if (request === '@napi-rs/canvas' || request?.startsWith('@napi-rs/canvas-') || request === 'ffmpeg-static') {
            return callback(null, `commonjs ${request}`)
          }
          callback()
        },
      ]
    }
    return config
  },
  images: {
    remotePatterns: [
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'https', hostname: 'localhost' },
      { protocol: 'https', hostname: '*.public.blob.vercel-storage.com' },
      ...siteImageHosts(),
    ],
  },
}

// Sentry only when DSN is configured (keeps local/CI builds lean)
if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  const { withSentryConfig } = require('@sentry/nextjs')
  module.exports = withSentryConfig(
    nextConfig,
    {
      silent: true,
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
    },
    {
      widenClientFileUpload: true,
      transpileClientSDK: true,
      tunnelRoute: '/monitoring',
      hideSourceMaps: true,
      disableLogger: true,
      automaticVercelMonitors: true,
    }
  )
} else {
  module.exports = nextConfig
}
