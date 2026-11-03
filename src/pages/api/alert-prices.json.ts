import type { APIRoute } from 'astro';
import { productViews } from '../../lib/data';
import { trackedRetailerLink, isAmazonUrl } from '../../lib/links';
import { SITE } from '../../config/site';
import type { AlertPrices } from '../../lib/price-alerts-core';

// Current best price per product, built with the site from data/ and read by the price-alert Worker
// (worker/price-alerts.ts) to validate signups and detect drops. Same numbers as the product pages; nothing private.
// Buy links go through /go (click counting, affiliate wraps); Amazon links are kept out of alert emails, like the newsletter.
export const GET: APIRoute = () => {
  const products: AlertPrices['products'] = {};
  let version = '';
  for (const p of productViews) {
    const row = p.best ? p.rows.find((r) => r.latest === p.best) : undefined;
    let buy: string | null = null;
    if (row && !isAmazonUrl(row.url)) {
      const href = trackedRetailerLink(row.retailer, row.url, { page: '/email/price-alert', id: p.slug, brand: p.brand });
      if (href.startsWith('/go?')) buy = SITE.url + href;
    }
    if (p.best && p.best.ts > version) version = p.best.ts;
    products[p.slug] = {
      slug: p.slug, name: p.name, path: p.path,
      price: p.best?.price ?? null,
      store: row ? row.retailerName.replace(' (brand site)', '') : null,
      date: p.best?.date ?? null,
      lowest: p.lowestSeen?.price ?? null,
      buy,
    };
  }
  const body: AlertPrices = { version, products };
  return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
};
