// GET /go?to=<encoded https URL>&s=<store>&id=<product slug>&p=<source page>
// Outbound click counter. Validates the destination against src/config/outbound.ts (no open redirect),
// records ONE anonymous click (Workers Analytics Engine binding CLICKS, plus a row in D1 binding CLICKS_DB, which is
// what the Cloudflare connector can query) and 302s to the destination. See docs/click-tracking.md.
// Stored per click: timestamp (automatic), store, product slug, source page, destination host, country,
// referrer host, device class. Never stored: IP address, full user agent, cookies, full referrer URL.
// No bindings (or a write error) -> still redirects, just without logging.
import { safeDestination, AMAZON_TRACKING_PARAMS } from '../src/config/outbound';

// Stokke's Nov 10, 2026 CJ link IDs ignore url= and redirect to the homepage.
// Older pages and sent newsletters still carry them, so /go replaces them with the evergreen deep link.
const LEGACY_STOKKE_IDS = new Set(['17380569', '17384325', '17384114', '17384331', '17384332', '17384327', '17384328', '17384335', '17384337', '17384121']);
const CJ_HOSTS = new Set(['www.anrdoezrs.net', 'www.dpbolvw.net', 'www.jdoqocy.com', 'www.kqzyfj.com', 'www.tkqlhce.com']);

export interface ClicksEnv { CLICKS?: AnalyticsEngineDataset; CLICKS_DB?: D1Database }
type Ctx = { waitUntil(p: Promise<unknown>): void };

const clean = (v: string | null, re: RegExp, max: number) => (v || '').replace(re, '').slice(0, max);

export function deviceClass(ua: string | null): string {
  const s = ua || '';
  if (!s) return 'unknown';
  if (/bot|crawl|spider|slurp|preview|facebookexternalhit|curl|wget|python|httpclient|headless|lighthouse/i.test(s)) return 'bot';
  if (/ipad|tablet|kindle|silk|(android(?!.*mobile))/i.test(s)) return 'tablet';
  if (/mobi|iphone|ipod|android|phone/i.test(s)) return 'mobile';
  return 'desktop';
}

export function refHost(referer: string | null): string {
  if (!referer) return '';
  try { return new URL(referer).hostname.toLowerCase().slice(0, 100); } catch { return ''; }
}

const HEADERS = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-content-type-options': 'nosniff' };

export function handleGo(request: Request, env: ClicksEnv, ctx?: Ctx): Response {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: HEADERS });
  const url = new URL(request.url);
  const dest = safeDestination(url.searchParams.get('to'));
  // Legacy links (old pages, sent newsletters) may carry our closed Amazon Associates tag: send them on untagged.
  if (dest && /(^|\.)amazon\.com$/i.test(dest.hostname)) for (const k of AMAZON_TRACKING_PARAMS) dest.searchParams.delete(k);
  if (dest && CJ_HOSTS.has(dest.hostname.toLowerCase())) {
    const m = dest.pathname.match(/^\/click-101912541-(\d+)$/);
    if (m && LEGACY_STOKKE_IDS.has(m[1]) && dest.searchParams.get('url')) {
      try {
        const target = new URL(dest.searchParams.get('url')!);
        if (target.protocol === 'https:' && (target.hostname === 'stokke.com' || target.hostname === 'www.stokke.com')) {
          dest.pathname = '/click-101912541-15735383';
        }
      } catch { /* leave malformed legacy destinations unchanged */ }
    }
  }
  if (!dest) {
    return new Response('This link points somewhere we don\'t send visitors. Go back to https://babysaleseason.com', { status: 400, headers: { ...HEADERS, 'content-type': 'text/plain; charset=utf-8' } });
  }
  const point = {
    store: clean(url.searchParams.get('s'), /[^a-z0-9-]/gi, 30).toLowerCase() || 'unknown',
    product: clean(url.searchParams.get('id'), /[^a-z0-9-]/gi, 80).toLowerCase(),
    page: clean(url.searchParams.get('p'), /[^a-z0-9/_-]/gi, 120) || '',
    host: dest.hostname.toLowerCase(),
    country: String(((request as any).cf?.country) || request.headers.get('cf-ipcountry') || '').slice(0, 2),
    ref: refHost(request.headers.get('referer')),
    device: deviceClass(request.headers.get('user-agent')),
  };
  // HEAD requests (link checkers, prefetchers) redirect but aren't counted.
  if (request.method === 'GET') {
    if (env.CLICKS) {
      try {
        env.CLICKS.writeDataPoint({
          indexes: [point.store],
          blobs: [point.store, point.product, point.page, point.host, point.country, point.ref, point.device],
          doubles: [1],
        });
      } catch { /* logging must never break the redirect */ }
    }
    if (env.CLICKS_DB) {
      try {
        const ts = new Date().toISOString();
        const write = env.CLICKS_DB.prepare('INSERT INTO clicks (ts, day, store, product, page, host, country, ref, device) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(ts, ts.slice(0, 10), point.store, point.product, point.page, point.host, point.country, point.ref, point.device).run().catch(() => {});
        if (ctx) ctx.waitUntil(write);
      } catch { /* never break the redirect */ }
    }
  }
  return new Response(null, { status: 302, headers: { ...HEADERS, location: dest.toString() } });
}
