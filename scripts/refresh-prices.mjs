#!/usr/bin/env node
// Refresh prices: fetches every collectable retailer URL in data/products.json,
// and APPENDS one dated snapshot per successful read to data/price-snapshots.jsonl.
// History is never rewritten. Failures are recorded in data/refresh-status.json.
//
// Usage: npm run refresh            (all products)
//        npm run refresh -- --only=uppababy-vista-v3,nuna-rava-next
//        npm run refresh -- --dry    (print, don't write)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchPrice } from './lib/extract.mjs';
import { medianPrice, isSuspiciouslyLow, OUTLIER_RULE } from '../src/lib/outliers.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const products = JSON.parse(fs.readFileSync(path.join(root, 'data/products.json'), 'utf8'));
const snapFile = path.join(root, 'data/price-snapshots.jsonl');
const statusFile = path.join(root, 'data/refresh-status.json');

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const only = args.only ? new Set(String(args.only).split(',')) : null;
const DRY = !!args.dry;
const onlyRetailer = args.retailer ? new Set(String(args.retailer).split(',')) : null;
const PER_HOST_DELAY_MS = Number(args.delay ?? 2500); // be polite: one request per host every 2.5s

const COLLECTABLE = new Set(['brand', 'albee', 'macrobaby']); // amazon/target: no legitimate public structured price without API access

const jobs = [];
for (const p of products) {
  if (only && !only.has(p.slug)) continue;
  for (const r of p.retailers) if (COLLECTABLE.has(r.retailer) && (!onlyRetailer || onlyRetailer.has(r.retailer))) jobs.push({ product: p.slug, retailer: r.retailer, url: r.url });
}
const byHost = new Map();
for (const j of jobs) { const h = new URL(j.url).host; if (!byHost.has(h)) byHost.set(h, []); byHost.get(h).push(j); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const now = new Date();
const date = now.toISOString().slice(0, 10);
const results = [];

await Promise.all([...byHost.entries()].map(async ([, list]) => {
  for (const [i, j] of list.entries()) {
    if (i) await sleep(PER_HOST_DELAY_MS);
    let res = await fetchPrice(j.url);
    if (!res.ok && /http-5\d\d|timeout/.test(res.error || '')) { await sleep(8000); res = await fetchPrice(j.url); }
    results.push({ ...j, res });
    console.log(`${res.ok ? 'OK  ' : 'FAIL'} ${j.product.padEnd(28)} ${j.retailer.padEnd(10)} ${res.ok ? '$' + res.price + (res.priceHigh ? '–$' + res.priceHigh : '') : res.error}`);
  }
}));

const snaps = results.filter((r) => r.res.ok).map((r) => ({
  date,
  ts: now.toISOString(),
  product: r.product,
  retailer: r.retailer,
  price: r.res.price,
  priceHigh: r.res.priceHigh ?? null, // highest in-stock variant (colors can be priced differently)
  listPrice: r.res.listPrice ?? null, // retailer's own "original/regular" price label, if shown (informational)
  availability: r.res.availability ?? null,
  method: r.res.method,
  url: r.url,
}));

// Flag suspicious new readings: far below the product's median so far (same rule the site uses to ignore
// one-off mis-reads, see src/lib/outliers.ts). Still appended (history is never rewritten); the site ignores it
// unless a later refresh sees the same price again. Re-check the page by hand when this fires.
const past = fs.existsSync(snapFile) ? fs.readFileSync(snapFile, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
const suspects = new Map();
for (const s of snaps) {
  const listed = new Set(products.find((p) => p.slug === s.product)?.retailers.map((r) => r.retailer) ?? []);
  const prior = past.filter((x) => x.product === s.product && listed.has(x.retailer));
  const median = prior.length >= OUTLIER_RULE.minReadings ? medianPrice(prior) : null;
  if (isSuspiciouslyLow(s.price, median)) suspects.set(`${s.product}|${s.retailer}`, { price: s.price, median });
}
for (const [key, v] of suspects) console.warn(`SUSPICIOUS ${key}: $${v.price} is under ${OUTLIER_RULE.belowMedian * 100}% of its median $${v.median}. Likely a mis-read (wrong variant/bundle on the page); the site ignores it unless the next refresh confirms it.`);

const status = JSON.parse(fs.existsSync(statusFile) ? fs.readFileSync(statusFile, 'utf8') : '{}');
for (const r of results) {
  const key = `${r.product}|${r.retailer}`;
  status[key] = { lastAttempt: now.toISOString(), ok: r.res.ok, error: r.res.ok ? null : r.res.error, lastSuccess: r.res.ok ? now.toISOString() : status[key]?.lastSuccess ?? null, ...(suspects.has(key) ? { suspectLow: suspects.get(key) } : {}) };
}

if (!DRY) {
  fs.appendFileSync(snapFile, snaps.map((s) => JSON.stringify(s)).join('\n') + (snaps.length ? '\n' : ''));
  fs.writeFileSync(statusFile, JSON.stringify(status, null, 2));
}
const okProducts = new Set(snaps.map((s) => s.product));
console.log(`\n${snaps.length}/${results.length} retailer prices collected; ${okProducts.size} products with at least one verified price; ${suspects.size} suspicious low reading(s). ${DRY ? '(dry run, nothing written)' : 'Appended to data/price-snapshots.jsonl'}`);
