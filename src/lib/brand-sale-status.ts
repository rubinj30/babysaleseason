// Whether a dated brand-sale should still be treated as current in titles, the homepage
// "Still running" line, and the brand-page sale block.
//
// Date rule is saleWindow / eventStatus (end date inclusive). For Stokke's holiday sale,
// after that announced end we also wait for the daily refresh to show brand-site sale
// prices gone, so a late-running sale isn't dropped on the calendar date alone.

import { events, eventStatus, productViews, TODAY, type ProductView, type SaleEvent } from './data';

// Tracked Stokke items with a known brand list/MSRP, used to confirm the holiday sale is still marked down.
export const STOKKE_SALE_PRICE_MARKERS = ['stokke-tripp-trapp', 'stokke-clikk', 'stokke-nomi'] as const;

export function stokkeBrandStillDiscounted(views: ProductView[] = productViews): boolean {
  return views.some((p) => {
    if (!(STOKKE_SALE_PRICE_MARKERS as readonly string[]).includes(p.slug)) return false;
    const row = p.rows.find((r) => r.retailer === 'brand' && !r.stale);
    const price = row?.latest?.price;
    const list = row?.latest?.listPrice ?? p.msrp?.amount;
    return price != null && list != null && price < list;
  });
}

export function brandSaleIsCurrent(e: SaleEvent, today = TODAY, views: ProductView[] = productViews): boolean {
  const s = eventStatus(e, today);
  if (s.state === 'live' || s.state === 'upcoming') return true;
  // After the announced end, keep Stokke current until a refresh shows sale prices gone.
  if (e.id === 'stokke-holiday-sale') return stokkeBrandStillDiscounted(views);
  return false;
}

export function stokkeHolidaySaleCurrent(today = TODAY, views: ProductView[] = productViews): boolean {
  const e = events.find((x) => x.id === 'stokke-holiday-sale');
  return e ? brandSaleIsCurrent(e, today, views) : false;
}
