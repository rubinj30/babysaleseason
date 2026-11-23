// Post-build SEO checks on ./dist: every indexable page has one <h1>, a title, a meta description,
// a canonical URL, valid JSON-LD (parses, has @context/@type, required Product/Offer/FAQ fields),
// and no accidental noindex. Run: npm run build && node scripts/check-seo.mjs
import fs from 'node:fs'; import path from 'node:path';
import { isNoindexPath, RETIRED_PATHS } from '../src/config/indexing.mjs';
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const pages = walk('dist').filter((f) => f.endsWith('.html'));
const errors = []; const warn = []; const types = {};
const titles = new Map();
const dec = (s) => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
function checkNode(n, where) {
  if (Array.isArray(n)) return n.forEach((x) => checkNode(x, where));
  if (!n || typeof n !== 'object') return;
  const t = n['@type'];
  if (t) types[t] = (types[t] || 0) + 1;
  if (t === 'Product') {
    if (!n.name) errors.push(`${where}: Product without name`);
    if (!n.offers && !n.review && !n.aggregateRating) errors.push(`${where}: Product needs offers/review/aggregateRating`);
    if (n.review || n.aggregateRating) errors.push(`${where}: we don't publish reviews/ratings`);
  }
  if (t === 'AggregateOffer') { if (!(Number(n.lowPrice) > 0) || !n.priceCurrency) errors.push(`${where}: AggregateOffer missing lowPrice/priceCurrency`); if (Number(n.lowPrice) > Number(n.highPrice)) errors.push(`${where}: lowPrice > highPrice`); }
  if (t === 'Offer') { if (!(Number(n.price) > 0) || !n.priceCurrency) errors.push(`${where}: Offer missing price/priceCurrency`); }
  if (t === 'BreadcrumbList') n.itemListElement.forEach((li, i) => { if (li.position !== i + 1 || !li.name || !/^https:\/\//.test(li.item)) errors.push(`${where}: bad breadcrumb item ${i + 1}`); });
  if (t === 'FAQPage') { if (!n.mainEntity?.length) errors.push(`${where}: empty FAQPage`); n.mainEntity.forEach((q) => { if (!q.name || !q.acceptedAnswer?.text) errors.push(`${where}: FAQ question missing text`); }); }
  for (const v of Object.values(n)) if (typeof v === 'object') checkNode(v, where);
}
for (const f of pages) {
  const html = fs.readFileSync(f, 'utf8');
  const rel = '/' + path.relative('dist', f).replace(/\.html$/, '').replace(/(^|\/)index$/, '');
  const noindex = /<meta name="robots" content="[^"]*noindex/.test(html);
  const is404 = rel === '/404';
  const wantNoindex = isNoindexPath(rel);
  if (noindex && !is404 && !rel.includes('/newsletter/thanks') && !wantNoindex) errors.push(`${rel}: unexpected noindex`);
  if (wantNoindex && !/<meta name="robots" content="noindex,follow"/.test(html)) errors.push(`${rel}: should have noindex,follow`);
  if (RETIRED_PATHS.includes(rel)) errors.push(`${rel}: retired page still built (it should only 301)`);
  const title = dec((html.match(/<title>(.*?)<\/title>/) || [])[1] || '');
  const desc = dec((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '');
  const canonical = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (!title) errors.push(`${rel}: no title`);
  if (!desc) errors.push(`${rel}: no meta description`);
  if (!canonical) errors.push(`${rel}: no canonical`);
  if (h1 !== 1) errors.push(`${rel}: ${h1} <h1> elements`);
  if (title.length > 75) warn.push(`${rel}: title ${title.length} chars`);
  if (desc.length > 170 || desc.length < 70) warn.push(`${rel}: description ${desc.length} chars`);
  if (!noindex) { if (titles.has(title)) errors.push(`${rel}: duplicate title with ${titles.get(title)}`); titles.set(title, rel); }
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let j; try { j = JSON.parse(m[1]); } catch (e) { errors.push(`${rel}: JSON-LD parse error ${e.message}`); continue; }
    if (j['@context'] !== 'https://schema.org') errors.push(`${rel}: JSON-LD without @context`);
    if (!j['@type'] && !j['@graph']) errors.push(`${rel}: JSON-LD without @type/@graph`);
    checkNode(j, rel);
  }
  for (const img of html.matchAll(/<img\b[^>]*>/g)) if (!/\balt=/.test(img[0])) errors.push(`${rel}: <img> without alt`);
  for (const m of html.matchAll(/\bhref=(["\'])(https?:\/\/(?:www\.)?amazon\.com[^"\']*)\1/gi)) {
    errors.push(`${rel}: direct Amazon href ${m[2]}`);
  }
}
// Homepage should not point searchers at noindexed pages, and should link the trade-in guide.
const home = fs.existsSync('dist/index.html') ? fs.readFileSync('dist/index.html', 'utf8') : '';
for (const m of home.matchAll(/\bhref=(["'])([^"']+)\1/g)) {
  const raw = m[2];
  let path;
  try { path = raw.startsWith('http') ? new URL(raw).pathname : raw.split('?')[0].split('#')[0]; } catch { continue; }
  if (isNoindexPath(path)) errors.push(`homepage links to noindexed ${path}`);
}
if (home && !/href=(["'])\/target-car-seat-trade-in\1/.test(home)) errors.push('homepage missing link to /target-car-seat-trade-in');
// Sitemap: no noindexed or retired URLs, and lastmod must not be the same date on every URL.
const sm = fs.existsSync('dist/sitemap-0.xml') ? fs.readFileSync('dist/sitemap-0.xml', 'utf8') : '';
const smUrls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
for (const u of smUrls) if (isNoindexPath(u) || RETIRED_PATHS.includes(u)) errors.push(`sitemap lists ${u}`);
const lastmods = new Set([...sm.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1]));
if (smUrls.length > 10 && lastmods.size < 3) errors.push(`sitemap lastmod has only ${lastmods.size} distinct dates`);
console.log(`${pages.length} pages checked. JSON-LD types:`, types);
warn.forEach((w) => console.log('warn:', w));
if (errors.length) { errors.forEach((e) => console.error('ERROR:', e)); process.exit(1); }
console.log('seo: all checks passed');
