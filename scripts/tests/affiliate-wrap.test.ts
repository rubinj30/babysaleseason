// Every commerce link to a CJ or Awin brand's own site must be wrapped in that network's tracking link.
// Run: npm test. Source-data checks always run; the built-HTML checks run when dist/ exists (npm run build first).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BRANDS } from '../../src/config/affiliates';
import { trackedRetailerLink, brandSiteLink } from '../../src/lib/links';
import { safeDestination } from '../../src/config/outbound';

const PID = '101912541';
const CJ_HOSTS = /^www\.(anrdoezrs|dpbolvw|jdoqocy|kqzyfj|tkqlhce)\.(net|com)$/;
// Brand-site host for each program brand (a brand is a "program" when it has a live template).
const SITE: Record<string, RegExp> = { Stokke: /(^|\.)stokke\.com$/, Nanit: /(^|\.)nanit\.com$/, Step2: /(^|\.)step2\.com$/ };
const programs = Object.entries(BRANDS).filter(([, w]) => w.template && !w.template.startsWith('TODO'));
assert.deepEqual(programs.map(([b]) => b).sort(), Object.keys(SITE).sort(), 'every live program has a brand-site host in this test; add new programs to SITE');
const isProgramHost = (h: string) => Object.values(SITE).some((re) => re.test(h));

function assertWrapped(brand: string, to: URL, dest: string, where: string) {
  const w = BRANDS[brand];
  if (w.template!.includes('anrdoezrs')) {
    assert.match(to.hostname, CJ_HOSTS, `${where}: CJ host`);
    assert.match(to.pathname, new RegExp(`^/click-${PID}-\\d+$`), `${where}: CJ path is click-${PID}-<link id>`);
    assert.equal(to.searchParams.get('url'), dest, `${where}: url= is the brand product page`);
    const sid = to.searchParams.get('sid') || '';
    assert.ok(sid.length > 0 && sid.length <= 64, `${where}: sid 1-64 chars, got ${sid.length}`);
    assert.doesNotMatch(sid, /["\/<>?\\*:'|]/, `${where}: sid has no CJ-illegal characters`);
    assert.doesNotMatch(to.search.split('&url=')[0], /sid=[^&]*\./, `${where}: CJ sid has no raw period`);
    assert.ok(to.toString().length <= 1000, `${where}: CJ click URL under 1000 chars`);
  } else {
    assert.equal(to.hostname, 'www.awin1.com', `${where}: Awin host`);
    assert.equal(to.pathname, '/cread.php');
    assert.equal(to.searchParams.get('awinmid'), '85105', `${where}: awinmid`);
    assert.equal(to.searchParams.get('awinaffid'), '3135721', `${where}: awinaffid`);
    assert.equal(to.searchParams.get('ued'), dest, `${where}: ued= is the brand product page`);
    const ref = to.searchParams.get('clickref') || '';
    assert.ok(ref.length > 0 && ref.length <= 50, `${where}: clickref 1-50 chars, got ${ref.length} (${ref})`);
  }
  assert.ok(safeDestination(to.toString()), `${where}: /go allows this destination`);
}

// 1. Source data: every brand-site row, and every announced deal, comes out wrapped, with s=<program>.
{
  const products = JSON.parse(fs.readFileSync('data/products.json', 'utf8'));
  let n = 0;
  for (const p of products) for (const r of p.retailers || []) {
    const host = new URL(r.url).hostname;
    if (!isProgramHost(host)) continue;
    assert.ok(programs.some(([b]) => b === p.brand), `${p.slug}: ${host} row belongs to a program brand`);
    const go = new URL(trackedRetailerLink(r.retailer, r.url, { page: '/x/' + p.slug, id: p.slug, brand: p.brand }), 'https://x.test');
    assert.equal(go.pathname, '/go');
    assertWrapped(p.brand, new URL(go.searchParams.get('to')!), r.url, p.slug);
    assert.equal(go.searchParams.get('s'), BRANDS[p.brand].store, `${p.slug}: s= is the program store`);
    n++;
  }
  assert.ok(n >= 20, 'found the program brand-site rows, got ' + n);
  const events = JSON.parse(fs.readFileSync('data/sale-events.json', 'utf8'));
  for (const e of events) for (const d of (e.announcedDeals || [])) {
    if (!d.url || !isProgramHost(new URL(d.url).hostname)) continue;
    const brand = Object.keys(SITE).find((b) => SITE[b].test(new URL(d.url).hostname))!;
    const go = new URL(brandSiteLink(brand, d.url, { id: d.id, page: '/sales-calendar' }), 'https://x.test');
    assertWrapped(brand, new URL(go.searchParams.get('to')!), d.url, d.id);
  }
}

// 2. Built pages: no commerce (rel=sponsored) link and no /go link points at a program brand's own site unwrapped.
if (fs.existsSync('dist')) {
  const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.html') ? [path.join(d, e.name)] : []);
  const dec = (s: string) => s.replace(/&#38;|&amp;/g, '&');
  let wrapped = 0;
  for (const f of walk('dist')) {
    const html = fs.readFileSync(f, 'utf8');
    for (const m of html.matchAll(/<a\s[^>]*>/g)) {
      const tag = m[0];
      const href = dec((tag.match(/href="([^"]*)"/) || [])[1] || '');
      if (href.startsWith('/go?')) {
        const to = new URL(new URL(href, 'https://x.test').searchParams.get('to') || 'https://invalid.test');
        assert.equal(isProgramHost(to.hostname), false, `${f}: /go link goes straight to ${to.hostname} without CJ/Awin wrapping`);
        if (CJ_HOSTS.test(to.hostname) || to.hostname === 'www.awin1.com') {
          const dest = new URL(to.searchParams.get('url') || to.searchParams.get('ued') || 'https://invalid.test');
          const brand = Object.keys(SITE).find((b) => SITE[b].test(dest.hostname));
          assert.ok(brand, `${f}: network link points at a program brand site (${dest.hostname})`);
          assertWrapped(brand!, to, dest.toString(), f + ' ' + href.slice(0, 80));
          assert.match(tag, /rel="sponsored nofollow noopener"/, `${f}: affiliate link is rel=sponsored`);
          wrapped++;
        }
      } else if (/^https?:/.test(href) && isProgramHost(new URL(href).hostname)) {
        // Only editorial citations may link straight to a program brand's site, and never as a sponsored link.
        assert.doesNotMatch(tag, /sponsored/, `${f}: unwrapped brand-site link is marked sponsored: ${href}`);
        assert.doesNotMatch(tag, /data-retailer|data-product/, `${f}: unwrapped commerce link to ${href}`);
      }
    }
  }
  assert.ok(wrapped > 100, 'saw the wrapped brand links in dist, got ' + wrapped);
} else console.log('affiliate-wrap: dist/ not built, skipped built-page checks');
console.log('affiliate-wrap: all tests passed');
