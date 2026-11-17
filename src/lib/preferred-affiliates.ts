// Preferred affiliate brands, highest priority first.
// On a same-percentage discount tie in newsletters and deal lists, earlier entries rank first.
// In newsletter "good prices," a preferred brand is featured only when its own site is even with
// or cheaper than other stores, and that brand-site row is the one we link (not a tied retailer).
// Stokke stays first; Nanit is next. Approved Nov 16, 2026 (Alex Neumann at Nanit), but Nanit
// brand-site links are not CJ-wrapped yet: no official welcome email with a link ID has arrived.
export const PREFERRED_AFFILIATE_BRANDS = ['Stokke', 'Nanit'] as const;

const BRAND_SITE_HOST: Record<string, RegExp> = {
  Stokke: /(^|\.)stokke\.com$/i,
  Nanit: /(^|\.)nanit\.com$/i,
};

export function preferredAffiliateRank(brand: string): number {
  const i = (PREFERRED_AFFILIATE_BRANDS as readonly string[]).indexOf(brand);
  return i < 0 ? 0 : PREFERRED_AFFILIATE_BRANDS.length - i;
}

export const isPreferredAffiliateBrand = (brand: string) => preferredAffiliateRank(brand) > 0;

// For Array.sort after a discount comparison: higher-priority brand first, otherwise 0 (stable).
export function comparePreferredAffiliate(aBrand: string, bBrand: string): number {
  return preferredAffiliateRank(bBrand) - preferredAffiliateRank(aBrand);
}

export function isPreferredBrandSiteUrl(brand: string, url: string): boolean {
  const re = BRAND_SITE_HOST[brand];
  if (!re) return false;
  try { return re.test(new URL(url).hostname); } catch { return false; }
}

// Non-preferred brands always pass (they can appear in good-price lists as before).
// Preferred brands pass only when the brand site has a price and it ties or beats other stores.
export function brandSiteTiedOrBest(opts: {
  brand: string;
  brandSitePrice: number | null | undefined;
  otherPrices: number[];
}): boolean {
  if (!isPreferredAffiliateBrand(opts.brand)) return true;
  if (opts.brandSitePrice == null) return false;
  if (!opts.otherPrices.length) return true;
  return opts.brandSitePrice <= Math.min(...opts.otherPrices) + 0.005;
}

// Descending discount, then preferred-brand tie-break. Used by the homepage "good prices" list.
export function compareDealDiscount(
  a: { brand: string; pctBelowMsrp: number | null },
  b: { brand: string; pctBelowMsrp: number | null },
): number {
  return (b.pctBelowMsrp ?? 0) - (a.pctBelowMsrp ?? 0) || comparePreferredAffiliate(a.brand, b.brand);
}
