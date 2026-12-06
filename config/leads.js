/**
 * ShalConnects Today → Leads: recent public Reddit posts from people looking for help with a store or website,
 * to answer by hand. Only titles matching `match` (and not `skip`) are kept.
 */
export const leads = {
  maxAgeHours: 6,
  max: 25,
  searches: [
    { subs: 'forhire', q: 'title:hiring (shopify OR woocommerce OR wordpress OR website OR "web developer" OR "web designer")', t: 'month' },
    {
      subs: 'shopify+ecommerce+woocommerce+Wordpress+smallbusiness+Entrepreneur+webdev',
      q: '"looking for" OR hire OR hiring OR recommend (developer OR designer OR expert OR freelancer OR agency)',
      t: 'week',
    },
  ],
  match: /hiring|hire|looking for|need(ed|s)?|recommend|seeking|wanted|help/i,
  skip: /\[for hire\]|\bfor hire\b/i,
}
