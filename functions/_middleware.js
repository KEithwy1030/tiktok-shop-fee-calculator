// Cloudflare Pages Functions middleware: logs page requests to Supabase,
// then lets Pages serve the page. (Root middleware.js is the Vercel format
// and does not run on Pages; this is the Pages equivalent.)
// The Supabase anon key below is a public client key; row-level security only
// allows inserts into site_requests, so it is safe to ship in code.

const SUPABASE_URL = 'https://hrqlyfsvhjvggnwksbbs.supabase.co/rest/v1/site_requests';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhycWx5ZnN2aGp2Z2dud2tzYmJzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY5MjAxMTUsImV4cCI6MjExMjQ5NjExNX0.AEoTOytPuABEEOxeNewt5uNFExSm9HxKrExr49FlKE4';
const SITE = 'tiktok-shop-fee-calculator';
const MATCHER = new Set(["/", "/index.html", "/tiktok-shop-fees-50-dollar-sale", "/tiktok-shop-fees-50-dollar-sale.html", "/tiktok-shop-referral-fee-by-category", "/tiktok-shop-referral-fee-by-category.html", "/tiktok-shop-affiliate-commission", "/tiktok-shop-affiliate-commission.html", "/privacy", "/privacy.html", "/llms.txt", "/robots.txt", "/sitemap.xml"]);

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);
  if (MATCHER.has(url.pathname)) {
    context.waitUntil(
      fetch(SUPABASE_URL, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          site: SITE,
          path: url.pathname,
          user_agent: request.headers.get('user-agent'),
          referer: request.headers.get('referer'),
          country: request.cf && request.cf.country ? request.cf.country : null,
        }),
      }).catch(() => {})
    );
  }
  return context.next();
}
