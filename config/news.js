const gnews = (q) => `https://news.google.com/rss/search?q=${encodeURIComponent(q)}+when:1d&hl=en-US&gl=US&ceid=US:en`

/** ShalConnects Today → News: newest `perTopic` headlines from each topic's feeds, refreshed in the 14:00 UTC run. */
export const news = {
  perTopic: 3,
  topics: [
    { label: 'World', feeds: ['https://feeds.bbci.co.uk/news/world/rss.xml', 'https://www.aljazeera.com/xml/rss/all.xml'] },
    { label: 'Tech & AI', feeds: ['https://techcrunch.com/feed/', gnews('artificial intelligence')] },
    { label: 'Bangladesh', feeds: [gnews('Bangladesh')] },
    { label: 'eCommerce & Shopify', feeds: [gnews('Shopify OR ecommerce')] },
  ],
}
