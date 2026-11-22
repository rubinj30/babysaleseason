// Pages we keep online (Reddit, newsletter and Pinterest visitors use them) but ask search engines not to index.
// Google listed every Step2 gift page as "Discovered - currently not indexed" (Nov 16, 2026); they're mostly
// template text, so they get <meta name="robots" content="noindex,follow"> and stay out of the sitemap.
// Shared by Base.astro (meta tag), astro.config.mjs (sitemap filter) and scripts/check-seo.mjs.

/** @param {string} path pathname without trailing slash, e.g. "/first-gifts/step2-charming-cottage" */
export function isNoindexPath(path) {
  const p = path.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  return p === '/brands/step2' || p.startsWith('/first-gifts/step2-');
}

// Retired "When does <brand> go on sale?" pages, 301'd to their brand pages (public/_redirects).
export const RETIRED_PATHS = ['/when-does-uppababy-go-on-sale', '/when-does-stokke-go-on-sale', '/when-does-snoo-go-on-sale'];
