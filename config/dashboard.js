const under = (...roots) => (p) => roots.some((r) => p === r || p.startsWith(`${r}/`))

/** Ideas and Lab (unfinished) live in Settings, in the Experiment panel. */
export const experimentHref = '/dashboard/integrations?panel=experiment'

/** Sidebar / bottom-bar sections — `icon` is a key into the Nav icon map. */
export const adminNav = [
  { href: '/dashboard', label: 'Today', icon: 'today', match: (p) => p === '/dashboard' },
  { href: '/dashboard/milestones', label: 'Milestones', icon: 'milestones', match: under('/dashboard/milestones') },
  { href: '/dashboard/quotes', label: 'Content', icon: 'content', match: under('/dashboard/quotes', '/dashboard/schedules') },
  { href: '/dashboard/subscribers', label: 'Audience', icon: 'audience', match: under('/dashboard/subscribers', '/dashboard/analytics') },
  { href: '/dashboard/print-orders', label: 'Shop', icon: 'shop', match: under('/dashboard/print-orders') },
  {
    href: '/dashboard/integrations',
    label: 'Settings',
    icon: 'settings',
    match: under('/dashboard/integrations', '/dashboard/tags', '/dashboard/scripture', '/dashboard/practice'),
  },
]

/** ShalConnects profile — Today home, then outreach (separate Resend). */
export const isShalPath = under('/dashboard/shal', '/dashboard/outreach')

export const shalConnectsNav = [
  { href: '/dashboard/shal', label: 'Today', icon: 'today', match: (p) => p === '/dashboard/shal' },
  { href: '/dashboard/outreach', label: 'Outreach', icon: 'audience', match: under('/dashboard/outreach') },
  { href: '/dashboard/shal/post', label: 'Post', icon: 'post', match: under('/dashboard/shal/post') },
]

export function navForPath(pathname) {
  return isShalPath(String(pathname || '')) ? shalConnectsNav : adminNav
}

/** Content is one calendar page; these old ?section= links open the matching side panel instead. */
export const contentPanels = { cards: 'all', new: 'new', bulk: 'bulk', week: 'week', yt: 'yt', tiktok: 'tiktok' }

/** Audience (with Insights) is one page; these old ?section= links open the matching side panel. */
export const audiencePanels = { list: 'list', sends: 'sends', tools: 'notify' }

/** Cards filter: anything not draft/scheduled is live on the site. */
export const quoteStatuses = [
  ['draft', 'Draft'],
  ['scheduled', 'Scheduled'],
  ['posted', 'Posted'],
]
export const quoteStatus = (quote) => (['draft', 'scheduled'].includes(quote.status) ? quote.status : 'posted')

export function filterQuotes(quotes, { q = '', tag = '', status = '' } = {}) {
  const needle = q.trim().toLowerCase()
  return quotes.filter((quote) => {
    if (tag && !quote.tags?.includes(tag)) return false
    if (status && quoteStatus(quote) !== status) return false
    if (!needle) return true
    const hay = [quote.text, quote.author, String(quote.n), quote.slug].filter(Boolean).join(' ').toLowerCase()
    return hay.includes(needle)
  })
}
