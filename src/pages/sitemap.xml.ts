import type { APIRoute } from 'astro';
// /sitemap.xml is the conventional location many tools try first. It's a sitemap index pointing at the
// files @astrojs/sitemap generates (same content as /sitemap-index.xml, which robots.txt references).
export const GET: APIRoute = ({ site }) =>
  new Response(
    `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${new URL('/sitemap-0.xml', site).href}</loc></sitemap></sitemapindex>`,
    { headers: { 'content-type': 'application/xml; charset=utf-8' } },
  );
