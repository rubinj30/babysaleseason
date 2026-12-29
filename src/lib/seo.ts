// Structured data (schema.org JSON-LD) and brand-page helpers. Everything here is derived from /data;
// nothing is invented. No ratings or reviews are marked up (we don't collect any).
import { SITE } from '../config/site';
import { brands, productViews, retailers, type ProductView } from './data';

const site = () => (process.env.SITE_URL || SITE.url).replace(/\/$/, '');
export const abs = (path: string) => site() + (path === '/' ? '/' : path);

export const ORG_ID = () => abs('/') + '#organization';
export const WEBSITE_ID = () => abs('/') + '#website';

export function organizationLd() {
  return {
    '@type': 'Organization',
    '@id': ORG_ID(),
    name: SITE.name,
    url: abs('/'),
    logo: { '@type': 'ImageObject', url: abs('/favicon.svg') },
    description: SITE.description,
    email: SITE.contactEmail,
    // sameAs: add official social profile URLs here once they exist (none today).
  };
}
export function websiteLd() {
  return { '@type': 'WebSite', '@id': WEBSITE_ID(), name: SITE.name, url: abs('/'), description: SITE.description, inLanguage: 'en-US', publisher: { '@id': ORG_ID() } };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

export function faqLd(faqs: { q: string; a: string }[]) {
  return { '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
}

export function itemListLd(name: string, items: { name: string; path: string }[]) {
  return { '@type': 'ItemList', name, numberOfItems: items.length, itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, url: abs(it.path) })) };
}

const AVAIL = ['InStock', 'OutOfStock', 'PreOrder', 'BackOrder', 'LimitedAvailability', 'OnlineOnly', 'SoldOut', 'Discontinued', 'InStoreOnly'];
function availabilityUrl(a: string | null) {
  if (!a) return undefined;
  const tail = a.split('/').pop()!;
  if (tail === 'LowStock') return 'https://schema.org/LimitedAvailability';
  return AVAIL.includes(tail) ? `https://schema.org/${tail}` : undefined;
}

// Product + AggregateOffer built from the latest dated snapshot per retailer. Returns null when we have
// no verified current price (a Product without offers/reviews/ratings is invalid for Google).
// No priceValidUntil: retailer prices change without notice and we re-check daily, so any date would be a guess.
export function productLd(p: ProductView, categoryName: string) {
  const fresh = p.rows.filter((r) => r.latest && !r.stale && !r.listingGone); // stale readings and removed listings aren't current offers
  const offers = fresh
    .map((r) => {
      const s = r.latest!;
      const o: Record<string, unknown> = {
        '@type': 'Offer',
        price: s.price.toFixed(2),
        priceCurrency: 'USD',
        url: r.url,
        seller: { '@type': 'Organization', name: r.retailer === 'brand' ? p.brand : retailers[r.retailer]?.name ?? r.retailer },
      };
      const av = availabilityUrl(s.availability);
      if (av) o.availability = av;
      return o;
    });
  if (!offers.length) return null;
  const prices = fresh.map((r) => r.latest!.price);
  return {
    '@type': 'Product',
    '@id': abs(p.path) + '#product',
    name: p.name,
    description: `${p.tagline}. ${p.name} prices tracked daily at ${p.rows.length} retailer${p.rows.length > 1 ? 's' : ''}.`,
    brand: { '@type': 'Brand', name: p.brand },
    category: categoryName,
    url: abs(p.path),
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'USD',
      lowPrice: Math.min(...prices).toFixed(2),
      highPrice: Math.max(...prices).toFixed(2),
      offerCount: offers.length,
      offers,
    },
  };
}

export const graph = (...nodes: (object | null | undefined)[]) => ({ '@context': 'https://schema.org', '@graph': nodes.filter(Boolean) });

// ---------- Brands ----------
export const brandSlug = (b: string) => b.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// How a brand reads in a question ("When does ___ go on sale?"). People search for the product, not the company, for SNOO.
const QUESTION_NAME: Record<string, string> = { 'Happiest Baby': 'SNOO' };
export const brandQuestionName = (b: string) => QUESTION_NAME[b] ?? b;

// Brand pages exist only for brands with a sourced sale pattern in data/brands.json (no thin pages).
export const brandPages = Object.keys(brands)
  .filter((b) => productViews.some((p) => p.brand === b))
  .map((b) => ({ brand: b, slug: brandSlug(b), path: `/brands/${brandSlug(b)}`, info: brands[b], products: productViews.filter((p) => p.brand === b) }));
export const brandPath = (b: string) => brandPages.find((x) => x.brand === b)?.path ?? null;

// Article markup for hand-written guides. dateModified is the editorial "Last updated" date shown on the page.
export function articleLd(a: { headline: string; description: string; path: string; datePublished: string; dateModified: string }) {
  return {
    '@type': 'Article',
    '@id': abs(a.path) + '#article',
    headline: a.headline,
    description: a.description,
    url: abs(a.path),
    mainEntityOfPage: abs(a.path),
    datePublished: a.datePublished,
    dateModified: a.dateModified,
    inLanguage: 'en-US',
    author: { '@id': ORG_ID() },
    publisher: { '@id': ORG_ID() },
  };
}
