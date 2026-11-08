// Opt-in preview of the proposed navigation. Public visitors stay on the current nav (0% assignment).
// The preview turns on only for ?nav_preview=new. ?nav_preview=current and ?nav_preview=off turn it off.
// No cookies, localStorage, or experiment exposures. See docs/nav-preview.md.

export const NAV_PREVIEW_PARAM = 'nav_preview';
export const NAV_PREVIEW_ON = 'new';
const NAV_PREVIEW_OFF = new Set(['current', 'off']);
const SITE_HOSTS = new Set(['babysaleseason.com', 'www.babysaleseason.com']);

export function navPreviewParam(search: string): string | null {
  const query = search.startsWith('?') ? search.slice(1) : search;
  return new URLSearchParams(query.split('#')[0]).get(NAV_PREVIEW_PARAM);
}

export function isNavPreviewOn(search: string): boolean {
  return navPreviewParam(search) === NAV_PREVIEW_ON;
}

/** Clean exit. Any other value, including a missing param, leaves the current nav in place. */
export function isNavPreviewOff(search: string): boolean {
  const value = navPreviewParam(search);
  return value != null && NAV_PREVIEW_OFF.has(value);
}

/** Same-origin page link, or an apex/www link while already on the site. Not /go, /e, or /api. */
export function isInternalPageLink(href: string, baseHref: string): boolean {
  const raw = href.trim();
  if (!raw || raw.startsWith('#')) return false;
  if (/^(mailto:|tel:|sms:|javascript:|data:|blob:)/i.test(raw)) return false;
  let url: URL;
  let base: URL;
  try {
    base = new URL(baseHref);
    url = new URL(raw, base);
  } catch {
    return false;
  }
  const same = url.origin === base.origin || (SITE_HOSTS.has(url.hostname) && SITE_HOSTS.has(base.hostname));
  if (!same) return false;
  const path = url.pathname.replace(/\/+$/, '') || '/';
  if (path === '/go' || path === '/e' || path === '/api' || path.startsWith('/api/')) return false;
  return true;
}

/**
 * Add nav_preview=new to an internal link. Other query params and the hash stay as written
 * (no re-encoding). /go, retailer, mailto, and hash-only links are returned unchanged.
 * A link that already sets nav_preview (including current/off, the clean exit) is left alone.
 */
export function applyNavPreview(href: string, baseHref: string): string {
  if (!isInternalPageLink(href, baseHref)) return href;
  const hashAt = href.indexOf('#');
  const hash = hashAt >= 0 ? href.slice(hashAt) : '';
  const before = hashAt >= 0 ? href.slice(0, hashAt) : href;
  const qAt = before.indexOf('?');
  const path = qAt >= 0 ? before.slice(0, qAt) : before;
  const query = qAt >= 0 ? before.slice(qAt + 1) : '';
  if (new URLSearchParams(query).has(NAV_PREVIEW_PARAM)) return href;
  return path + (query ? `?${query}&${NAV_PREVIEW_PARAM}=${NAV_PREVIEW_ON}` : `?${NAV_PREVIEW_PARAM}=${NAV_PREVIEW_ON}`) + hash;
}

/** Canonical URL for a path. Query and hash are dropped, including nav_preview. */
export function canonicalUrl(pathname: string, site: string | URL = 'https://babysaleseason.com'): string {
  const pathOnly = pathname.split(/[?#]/)[0];
  const cleanPath = pathOnly.replace(/(\/index)?\.html$/, '').replace(/\/$/, '') || '/';
  const base = typeof site === 'string' ? site : site.href;
  return new URL(cleanPath, base).toString();
}

/**
 * Headers for an HTML response whose URL carries nav_preview.
 * private, no-store so a preview response is never stored and reused for a normal visitor.
 * noindex so the param URL is not a second indexable copy. Non-HTML and clean URLs are untouched.
 */
export function previewAssetHeaders(url: URL, contentType: string): { 'cache-control'?: string; 'x-robots-tag'?: string } {
  if (!contentType.toLowerCase().includes('text/html')) return {};
  if (!url.searchParams.has(NAV_PREVIEW_PARAM)) return {};
  return { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' };
}

/**
 * In the document head, before first paint. Hides the preview UI unless html.nav-preview is set.
 * The current header is hidden only below the md breakpoint (768px), so desktop preview keeps it.
 * The two-row preview header is hidden from md up.
 */
export const previewCriticalCss = [
  '.nav-preview-only{display:none!important}',
  '@media (max-width:767px){html.nav-preview .nav-current{display:none!important}}',
  'html.nav-preview .nav-preview-header{display:block!important}',
  '@media (min-width:768px){html.nav-preview .nav-preview-header{display:none!important}}',
  'html.nav-preview .nav-preview-home:not([hidden]){display:block!important}',
  'html.nav-preview .nav-preview-panel:not([hidden]){display:block!important}',
  'html.nav-preview .nav-home-browse{display:none!important}',
  'html.nav-preview .nav-home-hero{padding-top:1.25rem}',
].join('');

// Browser boot. Kept as a string so the inline <head> script is classic (not a deferred module)
// and runs before the body is parsed. Logic matches the functions above; nav-preview.test.ts checks both.
export function clientScript(): string {
  return `(function(){
  var params = new URLSearchParams(location.search);
  if (!params.has('nav_preview')) return;
  var meta = document.createElement('meta');
  meta.setAttribute('name', 'robots');
  meta.setAttribute('content', 'noindex');
  document.head.appendChild(meta);
  if (params.get('nav_preview') !== 'new') return;
  document.documentElement.classList.add('nav-preview');
  var SITE_HOSTS = { 'babysaleseason.com': 1, 'www.babysaleseason.com': 1 };
  function isInternalPageLink(href, baseHref) {
    var raw = href.trim();
    if (!raw || raw.charAt(0) === '#') return false;
    if (/^(mailto:|tel:|sms:|javascript:|data:|blob:)/i.test(raw)) return false;
    var url, base;
    try { base = new URL(baseHref); url = new URL(raw, base); } catch (e) { return false; }
    var same = url.origin === base.origin || (SITE_HOSTS[url.hostname] && SITE_HOSTS[base.hostname]);
    if (!same) return false;
    var path = url.pathname.replace(/\\/+$/, '') || '/';
    if (path === '/go' || path === '/e' || path === '/api' || path.indexOf('/api/') === 0) return false;
    return true;
  }
  function applyNavPreview(href, baseHref) {
    if (!isInternalPageLink(href, baseHref)) return href;
    var hashAt = href.indexOf('#');
    var hash = hashAt >= 0 ? href.slice(hashAt) : '';
    var before = hashAt >= 0 ? href.slice(0, hashAt) : href;
    var qAt = before.indexOf('?');
    var path = qAt >= 0 ? before.slice(0, qAt) : before;
    var query = qAt >= 0 ? before.slice(qAt + 1) : '';
    if (new URLSearchParams(query).has('nav_preview')) return href;
    return path + (query ? '?' + query + '&nav_preview=new' : '?nav_preview=new') + hash;
  }
  function rewrite(a) {
    var href = a.getAttribute('href');
    if (!href) return;
    var next = applyNavPreview(href, location.href);
    if (next !== href) a.setAttribute('href', next);
  }
  function onActivate(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var a = t.closest('a[href]');
    if (a) rewrite(a);
  }
  document.addEventListener('click', onActivate, true);
  document.addEventListener('auxclick', onActivate, true);
  document.addEventListener('contextmenu', onActivate, true);
  function boot() {
    var links = document.querySelectorAll('a[href]');
    for (var i = 0; i < links.length; i++) rewrite(links[i]);
    var button = document.getElementById('nav-preview-toggle');
    if (!button) return;
    var panel = document.getElementById(button.getAttribute('aria-controls') || '');
    var chevron = button.querySelector('[data-chevron]');
    function setOpen(open) {
      if (!panel) return;
      if (open) panel.removeAttribute('hidden');
      else panel.setAttribute('hidden', '');
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (chevron) chevron.textContent = open ? '\\u2212' : '+';
      if (open) window.scrollTo(0, 0);
    }
    button.addEventListener('click', function () { setOpen(button.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || button.getAttribute('aria-expanded') !== 'true') return;
      e.preventDefault();
      setOpen(false);
      button.focus();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();`;
}
