/**
 * ShalConnects Today → Leads: recent public posts from people looking for help with a store or website,
 * to answer by hand. Feeds are Google Alerts RSS links (google.com/alerts → "Deliver to: RSS feed"), set in
 * LEAD_FEEDS (comma-separated). Only titles matching `match` (and not `skip`) are kept.
 */
export const leads = {
  maxAgeHours: 6,
  max: 25,
  feeds: () => String(process.env.LEAD_FEEDS || '').split(',').map((u) => u.trim()).filter(Boolean),
  match: /hiring|hire|looking for|need(ed|s)?|recommend|seeking|wanted|help/i,
  skip: /for hire\b/i,
}
