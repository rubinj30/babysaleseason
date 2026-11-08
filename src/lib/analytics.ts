// Privacy-safe PostHog for a static marketing site.
// In-memory only: no cookie, no localStorage, no identify, no cross-visit id.
// Public client key. Override at build time with PUBLIC_POSTHOG_KEY / PUBLIC_POSTHOG_HOST.

export const DEFAULT_POSTHOG_KEY = 'phc_z7trSVsWrFURGaTwLxDcAER3rynWL3VjdsSREEGQbVeN';
export const DEFAULT_POSTHOG_HOST = 'https://us.i.posthog.com';

export const posthogPrivacyConfig = {
  persistence: 'memory' as const,
  person_profiles: 'never' as const,
  autocapture: false,
  // One $pageview is sent manually, after nav_variant is registered.
  capture_pageview: false,
  capture_pageleave: false,
  capture_dead_clicks: false,
  capture_exceptions: false,
  capture_heatmaps: false,
  capture_performance: false,
  disable_session_recording: true,
  disable_surveys: true,
  enable_recording_console_log: false,
  rageclick: false,
  respect_dnt: true,
  // Remote config must not turn recording, autocapture, or surveys back on.
  advanced_disable_flags: true,
  mask_all_text: true,
  mask_all_element_attributes: true,
  logs: { captureConsoleLogs: false },
  property_denylist: ['email', '$email', 'name', 'phone', 'due_date', 'due_month', 'due_year', 'baby_stage', 'website', 'password'],
};

const ALLOWED_EVENTS = new Set(['$pageview', 'retailer_clicked', 'newsletter_signup_submitted', 'newsletter_signup_completed']);
const URL_KEYS = new Set([
  '$current_url',
  '$pathname',
  '$referrer',
  '$initial_current_url',
  '$initial_referrer',
  '$session_entry_url',
  '$session_entry_referrer',
]);
const DROP_KEYS = new Set([
  ...posthogPrivacyConfig.property_denylist,
  '$set',
  '$set_once',
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'gclid',
  'gclsrc',
  'dclid',
  'gbraid',
  'wbraid',
  'fbclid',
  'msclkid',
  'twclid',
  'li_fat_id',
  'mc_cid',
  'igshid',
  'ttclid',
  'nav_preview',
  'due',
  'stage',
  'date',
]);
const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/;
const SLUG_RE = /^[a-z0-9][a-z0-9_-]{0,80}$/i;
const BLOCKED_EVENTS = new Set([
  '$identify',
  '$set',
  '$create_alias',
  '$groupidentify',
  '$exception',
  '$web_vitals',
  '$rageclick',
  '$dead_click',
  '$heatmap',
  '$$heatmap',
  '$snapshot',
  '$pageleave',
  '$feature_flag_called',
  '$opt_in',
]);

export type PostHogBoot = { token: string; host: string; enabled: boolean };
export type RetailerClick = { page_path: string; retailer: string; product_slug: string };
export type ClickDedupe = { el: object | null; at: number };
export type AnalyticsEvent = { event?: string; properties?: Record<string, unknown> | null; $set?: unknown; $set_once?: unknown };

type PostHogStub = {
  init: (token: string, config: Record<string, unknown>) => void;
  capture: (event: string, properties?: Record<string, unknown>) => void;
  register: (properties: Record<string, unknown>) => void;
};

declare global {
  interface Window {
    posthog?: PostHogStub;
    __BSS_POSTHOG__?: PostHogBoot;
    __bssAnalytics?: boolean;
    doNotTrack?: string | null;
  }
}

export function posthogPublicConfig(env: { PUBLIC_POSTHOG_KEY?: string; PUBLIC_POSTHOG_HOST?: string } = {}): { token: string; host: string } {
  const rawToken = (env.PUBLIC_POSTHOG_KEY || '').trim();
  const token = /^phc_[A-Za-z0-9]+$/.test(rawToken) ? rawToken : DEFAULT_POSTHOG_KEY;
  const rawHost = ((env.PUBLIC_POSTHOG_HOST || '').trim() || DEFAULT_POSTHOG_HOST).replace(/\/+$/, '');
  try {
    const url = new URL(rawHost);
    if (url.protocol !== 'https:') return { token, host: DEFAULT_POSTHOG_HOST };
    return { token, host: url.origin };
  } catch {
    return { token, host: DEFAULT_POSTHOG_HOST };
  }
}

export function posthogInitOptions(host: string) {
  return { api_host: host, ...posthogPrivacyConfig };
}

/** `?nav_preview=new|current` only. Other values, including off, are not a variant. */
export function navVariant(search: string): 'new' | 'current' | null {
  const query = (search.startsWith('?') ? search.slice(1) : search).split('#')[0] ?? '';
  const value = new URLSearchParams(query).get('nav_preview');
  return value === 'new' || value === 'current' ? value : null;
}

export function readDoNotTrack(values: Array<string | null | undefined>): boolean {
  return values.some((value) => value === '1' || value === 'yes');
}

export function analyticsAllowed(opts: { enabled: boolean; hostname: string; doNotTrack: boolean }): boolean {
  if (!opts.enabled || opts.doNotTrack) return false;
  return opts.hostname === 'babysaleseason.com' || opts.hostname === 'www.babysaleseason.com';
}

/** Public path only. Query string and fragment are dropped. */
export function pagePathOnly(pathname: string): string {
  const path = (pathname || '/').split(/[?#]/)[0] || '/';
  return path.replace(/\.html$/, '').replace(/\/index$/, '/').replace(/(.)\/$/, '$1') || '/';
}

/** Drop the query string and fragment from a URL or a path. */
export function stripUrl(value: string): string {
  const raw = value.trim();
  if (!raw) return raw;
  const noHash = raw.split('#')[0] ?? raw;
  try {
    const absolute = /^[a-z][a-z0-9+.-]*:/i.test(noHash);
    const url = absolute ? new URL(noHash) : new URL(noHash, 'https://babysaleseason.com');
    url.search = '';
    url.hash = '';
    return absolute ? url.origin + url.pathname : url.pathname || '/';
  } catch {
    return noHash.split('?')[0] ?? noHash;
  }
}

function cleanSlug(value: string | null | undefined): string {
  const v = (value || '').trim();
  if (!v || v.includes('@') || /[?#/]/.test(v)) return '';
  return SLUG_RE.test(v) ? v : '';
}

export function sanitizeProperties(props: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props)) {
    if (DROP_KEYS.has(key) || key.startsWith('utm_') || key === '$set' || key === '$set_once') continue;
    if (value && typeof value === 'object') continue;
    if (key === 'nav_variant') {
      if (value === 'new' || value === 'current') out.nav_variant = value;
      continue;
    }
    if (typeof value === 'string') {
      const strip = URL_KEYS.has(key) || (/[?#]/.test(value) && (key.startsWith('$') || key === 'page_path'));
      const next = strip ? stripUrl(value) : value;
      if (EMAIL_RE.test(next)) continue;
      out[key] = next;
      continue;
    }
    out[key] = value;
  }
  return out;
}

export function beforeSend<T extends AnalyticsEvent>(event: T | null): T | null {
  if (!event) return event;
  if (!event.event || BLOCKED_EVENTS.has(event.event) || !ALLOWED_EVENTS.has(event.event)) return null;
  delete event.$set;
  delete event.$set_once;
  if (event.properties && typeof event.properties === 'object') event.properties = sanitizeProperties(event.properties);
  return event;
}

export type RetailerClickAttrs = { retailer?: string; product?: string; page?: string; sponsored?: boolean };

/**
 * One event for a buy link. A /go URL is never also counted as Amazon, even when `to` is an Amazon URL.
 * Citation links (Amazon, but not rel=sponsored and not marked amazon) are not retailer clicks.
 */
export function retailerClickFromHref(href: string, currentPath: string, attrs: RetailerClickAttrs = {}): RetailerClick | null {
  let url: URL;
  try {
    url = new URL(href, 'https://babysaleseason.com');
  } catch {
    return null;
  }
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const dataRetailer = cleanSlug(attrs.retailer);
  const dataProduct = cleanSlug(attrs.product);
  const dataPage = attrs.page ? pagePathOnly(attrs.page) : '';
  if (dataPage.includes('@')) return null;

  if (path === '/go') {
    const retailer = dataRetailer || cleanSlug(url.searchParams.get('s'));
    if (!retailer) return null;
    const product = dataProduct || cleanSlug(url.searchParams.get('id'));
    const page = dataPage || pagePathOnly(url.searchParams.get('p') || '') || pagePathOnly(currentPath);
    if (!page || page.includes('@')) return null;
    return { page_path: page, retailer, product_slug: product };
  }

  if (!/(^|\.)amazon\.com$/i.test(url.hostname)) return null;
  if (attrs.sponsored !== true && dataRetailer !== 'amazon') return null;
  const page = dataPage || pagePathOnly(currentPath);
  if (!page || page.includes('@')) return null;
  return { page_path: page, retailer: 'amazon', product_slug: dataProduct };
}

/** Same element firing twice (click + a duplicate) counts once. A different anchor still counts. */
export function shouldCountClick(state: ClickDedupe, el: object, now: number, windowMs = 500): boolean {
  if (state.el === el && now - state.at < windowMs) return false;
  state.el = el;
  state.at = now;
  return true;
}

const clickState: ClickDedupe = { el: null, at: 0 };

export function capture(event: string, properties?: Record<string, unknown>) {
  if (!window.__bssAnalytics || !ALLOWED_EVENTS.has(event)) return;
  const ph = window.posthog;
  if (!ph) return;
  const props: Record<string, string> = {};
  const page = properties?.page_path;
  if (typeof page === 'string') {
    const clean = pagePathOnly(page);
    if (clean && !clean.includes('@')) props.page_path = clean;
  }
  const variant = navVariant(location.search);
  if (variant) props.nav_variant = variant;
  for (const key of ['retailer', 'product_slug'] as const) {
    const value = properties?.[key];
    if (typeof value !== 'string') continue;
    const slug = key === 'product_slug' && value === '' ? '' : cleanSlug(value);
    if (key === 'retailer' && slug) props.retailer = slug;
    if (key === 'product_slug' && (slug || value === '')) props.product_slug = slug;
  }
  ph.capture(event, props);
}

function onRetailerClick(event: Event) {
  try {
    const node = event.target;
    const el = node instanceof Element ? node : node instanceof Node ? node.parentElement : null;
    if (!el) return;
    const anchor = el.closest('a[href]');
    if (!(anchor instanceof HTMLAnchorElement)) return;
    const href = anchor.getAttribute('href') || '';
    if (!href) return;
    const props = retailerClickFromHref(href, location.pathname, {
      retailer: anchor.dataset.retailer,
      product: anchor.dataset.product,
      page: anchor.dataset.page,
      sponsored: (anchor.getAttribute('rel') || '').split(/\s+/).includes('sponsored'),
    });
    if (!props) return;
    if (!shouldCountClick(clickState, anchor, Date.now())) return;
    capture('retailer_clicked', props);
  } catch {
    /* a tracking failure must not stop the click */
  }
}

export function startAnalytics(): void {
  try {
    const boot = window.__BSS_POSTHOG__;
    if (!boot || window.__bssAnalytics) return;
    const doNotTrack = readDoNotTrack([navigator.doNotTrack, window.doNotTrack]);
    // Skip init on DNT so the SDK never persists an opt-out in localStorage (consent storage is separate from persistence: memory).
    if (!analyticsAllowed({ enabled: boot.enabled, hostname: location.hostname, doNotTrack })) return;
    const ph = window.posthog;
    if (!ph) return;
    const { token, host } = posthogPublicConfig({ PUBLIC_POSTHOG_KEY: boot.token, PUBLIC_POSTHOG_HOST: boot.host });
    window.__bssAnalytics = true;
    ph.init(token, { ...posthogInitOptions(host), before_send: beforeSend });
    const variant = navVariant(location.search);
    if (variant) ph.register({ nav_variant: variant });
    const pageProps: Record<string, string> = { page_path: pagePathOnly(location.pathname) };
    if (variant) pageProps.nav_variant = variant;
    ph.capture('$pageview', pageProps);
    document.addEventListener('click', onRetailerClick);
  } catch {
    /* analytics must never break the page */
  }
}

// Official array.js stub. Defines posthog.init but does not call it; startAnalytics() does, after the privacy gate.
const POSTHOG_STUB = `!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="capture identify alias people.set people.set_once set_config register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled onFeatureFlags getFeatureFlag getFeatureFlagPayload reloadFeatureFlags group updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures getActiveMatchingSurveys getSurveys getNextSurveyStep onSessionId".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);`;

/** Inline boot. Sets the public config and the stub. Does not call posthog.init. */
export function posthogBootScript(boot: PostHogBoot): string {
  const payload = JSON.stringify({ token: boot.token, host: boot.host, enabled: !!boot.enabled });
  return `window.__BSS_POSTHOG__=${payload};\n${POSTHOG_STUB}`;
}
