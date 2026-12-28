// Real <lastmod> dates for the sitemap (astro.config.mjs). Each URL gets the date its own content last changed,
// not the build date:
// - product pages: the last day any tracked retailer's price or stock for that product changed
//   (from data/price-snapshots.jsonl; a reading that repeats yesterday's price doesn't count as a change),
//   or the product's own entry in products.json, known-sale-prices.json or PRODUCT_COPY/PRODUCT_META changed
// - brand pages: the latest of their products' dates, their data/brands.json entry and their BRAND_COPY entry
//   (src/config/seo-copy.ts), each dated by the git commit that last changed it
// - category, gift-guide and brand index pages: the latest date among the pages they list
// - hand-written guides: the git date of their source file (plus data/sale-events.json for event-driven pages)
// Uncommitted edits count as today, so a preview build reflects what changed.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const git = (args) => { try { return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 << 20 }); } catch { return ''; } };
const dirty = (file) => git(['status', '--porcelain', '--', file]).trim() !== '';
const max = (...ds) => ds.filter(Boolean).sort().at(-1) ?? '';

/** Last commit date of a file (today if it has uncommitted edits). */
export const gitDate = (file) => (dirty(file) ? today : git(['log', '-1', '--format=%cs', '--', file]).trim());

/** For a file whose content splits into keyed sections, the date each section last changed in git history. */
function sectionDates(file, extract) {
  const commits = git(['log', '--reverse', '--format=%H %cs', '--', file]).trim().split('\n').filter(Boolean).map((l) => l.split(' '));
  const out = {}; let prev = {};
  const apply = (text, date) => {
    let cur; try { cur = extract(text); } catch { return; }
    for (const [k, v] of Object.entries(cur)) if (prev[k] !== v) out[k] = date;
    prev = cur;
  };
  for (const [sha, date] of commits) apply(git(['show', `${sha}:${file}`]), date);
  if (dirty(file) && fs.existsSync(file)) apply(fs.readFileSync(file, 'utf8'), today);
  return out;
}

const brandsJsonDates = sectionDates('data/brands.json', (t) => Object.fromEntries(Object.entries(JSON.parse(t)).map(([k, v]) => [k, JSON.stringify(v)])));
// Keyed blocks of a TS object literal (`export const NAME ... = {` ... `};`, keys at two-space indent).
const objectBlocks = (t, name) => {
  const start = t.indexOf(`export const ${name}`); if (start < 0) return {};
  const body = t.slice(start, t.indexOf('\n};', start));
  const out = {}; let key = null; let buf = [];
  for (const line of body.split('\n').slice(1)) {
    const m = line.match(/^  (?:'([^']+)'|(\w[\w ]*)): \{/);
    if (m) { if (key) out[key] = buf.join('\n'); key = m[1] ?? m[2]; buf = []; }
    buf.push(line);
  }
  if (key) out[key] = buf.join('\n');
  return out;
};
const productCopyDates = sectionDates('src/config/seo-copy.ts', (t) => ({ ...objectBlocks(t, 'PRODUCT_COPY'), ...Object.fromEntries(Object.entries(objectBlocks(t, 'PRODUCT_META')).map(([k, v]) => [`meta:${k}`, v])) }));
const productJsonDates = sectionDates('data/products.json', (t) => Object.fromEntries(JSON.parse(t).map((p) => [p.slug, JSON.stringify(p)])));
const knownSaleDates = sectionDates('data/known-sale-prices.json', (t) => Object.fromEntries(Object.entries(JSON.parse(t)).map(([k, v]) => [k, JSON.stringify(v)])));
// BRAND_COPY entries are top-level keys at two-space indent inside `export const BRAND_COPY ... = {` ... `};`
const brandCopyDates = sectionDates('src/config/seo-copy.ts', (t) => objectBlocks(t, 'BRAND_COPY'));

// Last price/stock change per product.
const productDates = {};
{
  const last = {};
  for (const line of fs.readFileSync('data/price-snapshots.jsonl', 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const s = JSON.parse(line);
    const k = `${s.product}|${s.retailer}`;
    const sig = `${s.price}|${s.priceHigh ?? ''}|${s.availability ?? ''}`;
    if (last[k] !== sig) { last[k] = sig; productDates[s.product] = max(productDates[s.product], s.date); }
  }
}

const products = JSON.parse(fs.readFileSync('data/products.json', 'utf8'));
const brands = Object.keys(JSON.parse(fs.readFileSync('data/brands.json', 'utf8')));
const brandSlug = (b) => b.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const productDate = (p) => max(productDates[p.slug], productJsonDates[p.slug], knownSaleDates[p.slug], productCopyDates[p.slug], productCopyDates[`meta:${p.slug}`]);

const map = {};
for (const p of products) map[`/${p.category}/${p.slug}`] = productDate(p);
const cats = [...new Set(products.map((p) => p.category))];
for (const c of cats) map[`/${c}`] = max(...products.filter((p) => p.category === c).map(productDate));
// Brands without a BRAND_COPY entry use the template's fallback title/meta, so a template change updates them too.
const brandTemplateDate = gitDate('src/pages/brands/[brand].astro');
for (const b of brands) map[`/brands/${brandSlug(b)}`] = max(...products.filter((p) => p.brand === b).map(productDate), brandsJsonDates[b], brandCopyDates[b], brandCopyDates[b] ? '' : brandTemplateDate);
map['/brands'] = max(...brands.map((b) => map[`/brands/${brandSlug(b)}`]), gitDate('src/pages/brands/index.astro'));

const events = gitDate('data/sale-events.json');
const page = (f) => gitDate(`src/pages/${f}`);
Object.assign(map, {
  '/': max(page('index.astro'), ...products.map(productDate)),
  '/first-holiday-birthday-gifts': max(page('first-holiday-birthday-gifts.astro'), map['/first-gifts']),
  '/black-friday-baby-gear': max(page('black-friday-baby-gear.astro'), events),
  '/sales-calendar': max(page('sales-calendar.astro'), events),
  '/when-do-car-seats-go-on-sale': max(page('when-do-car-seats-go-on-sale.astro'), events),
  '/when-do-strollers-go-on-sale': max(page('when-do-strollers-go-on-sale.astro'), events),
  '/target-car-seat-trade-in': max(page('target-car-seat-trade-in.astro'), events),
  '/registry-completion-discounts': page('registry-completion-discounts.astro'),
  '/plan': max(page('plan.astro'), events),
  '/about': page('about.astro'),
  '/privacy': page('privacy.astro'),
  '/terms': page('terms.astro'),
  '/disclosure': page('disclosure.astro'),
  '/newsletter': page('newsletter/index.astro'),
});

/** lastmod (YYYY-MM-DD) for a pathname, or '' when unknown. */
export const lastmodFor = (path) => map[path] || '';
export const LASTMOD = map;
