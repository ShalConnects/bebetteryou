const q = encodeURIComponent

/** ShalConnects Today → Find work: the daily 10–15 minute lead hunt, one click per place buyers actually post. */
export const findWork = [
  { label: 'Upwork: Shopify jobs, newest', url: `https://www.upwork.com/nx/search/jobs/?q=${q('shopify')}&sort=recency` },
  { label: 'Upwork: WooCommerce / WordPress jobs', url: `https://www.upwork.com/nx/search/jobs/?q=${q('woocommerce OR wordpress')}&sort=recency` },
  { label: 'Reddit r/forhire: [Hiring] posts', url: `https://www.reddit.com/r/forhire/search/?q=${q('flair:Hiring shopify OR wordpress OR website')}&restrict_sr=1&sort=new` },
  { label: 'Reddit: store owners asking for help', url: 'https://www.reddit.com/r/shopify+ecommerce+woocommerce+Wordpress+smallbusiness/new/' },
  { label: 'LinkedIn posts: "looking for a Shopify developer" (24h)', url: `https://www.linkedin.com/search/results/content/?keywords=${q('"looking for a shopify developer"')}&datePosted=${q('"past-24h"')}&sortBy=${q('"date_posted"')}` },
  { label: 'X: "need a Shopify developer" (latest)', url: `https://x.com/search?q=${q('"need a shopify developer" OR "looking for a shopify developer"')}&f=live` },
]
