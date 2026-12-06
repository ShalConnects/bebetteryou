const reddit = (subs, q, t = 'week') =>
  `https://www.reddit.com/r/${subs}/search.rss?${new URLSearchParams({ q, restrict_sr: '1', sort: 'new', t })}`

/**
 * ShalConnects Today → Leads: recent public posts from people looking for help with a store or website,
 * to answer by hand. Only titles matching `match` (and not `skip`) are kept.
 */
export const leads = {
  maxAgeHours: 6,
  max: 25,
  feeds: [
    reddit('forhire', 'title:hiring (shopify OR woocommerce OR wordpress OR website OR "web developer" OR "web designer")', 'month'),
    reddit('shopify+ecommerce+woocommerce+Wordpress+smallbusiness+Entrepreneur+webdev', '"looking for" OR hire OR hiring OR recommend (developer OR designer OR expert OR freelancer OR agency)'),
  ],
  match: /hiring|hire|looking for|need(ed|s)?|recommend|seeking|wanted|help/i,
  skip: /\[for hire\]|\bfor hire\b/i,
}
