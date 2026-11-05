#!/usr/bin/env node
// Product photos: downloads each image listed in data/product-images.json and writes two square WebP files per product
//   public/images/products/<slug>.webp        (sizes.large px, product page)
//   public/images/products/<slug>-thumb.webp  (sizes.thumb px, product cards)
//   public/images/products/<slug>-720.webp    (sizes.hero px, product page on high-DPI screens, via srcset)
// The product is trimmed of empty margins, centered on white and padded to a square, so every file has the same
// width/height (set on the <img> tags, no layout shift). Originals are cached in .image-cache/ (gitignored).
//
// Usage: node scripts/product-images.mjs                 (only products whose WebP files are missing)
//        node scripts/product-images.mjs --only=a,b      (redo these)  --force (redo all)
// Rules: brand's own product image (or an authorized retailer's when the brand page has none/blocks us); never
// Amazon-hosted images (m.media-amazon.com etc.: the Associates agreement only allows them through Amazon's tools).
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const manifestFile = path.join(root, 'data/product-images.json');
const M = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
const products = JSON.parse(fs.readFileSync(path.join(root, 'data/products.json'), 'utf8'));
const outDir = path.join(root, 'public/images/products');
const cacheDir = path.join(root, '.image-cache');
fs.mkdirSync(outDir, { recursive: true }); fs.mkdirSync(cacheDir, { recursive: true });
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? true]; }));
const only = args.only ? new Set(String(args.only).split(',')) : null;
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const { large, thumb, hero } = M.sizes;

async function original(slug, url) {
  if (/amazon\.|media-amazon|ssl-images-amazon/i.test(url)) throw new Error('Amazon-hosted image not allowed');
  const f = path.join(cacheDir, slug + '.orig');
  if (fs.existsSync(f) && !args.force && !(only && only.has(slug))) return fs.readFileSync(f);
  const r = await fetch(url, { headers: { 'user-agent': UA, accept: 'image/avif,image/webp,image/png,image/jpeg,*/*' }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const b = Buffer.from(await r.arrayBuffer());
  fs.writeFileSync(f, b);
  return b;
}

async function square(buf, crop, size, quality) {
  let img = sharp(buf).flatten({ background: '#ffffff' });
  if (crop) {
    const m = await sharp(buf).metadata();
    const top = Math.round(m.height * (crop.top ?? 0)), height = Math.round(m.height * (crop.height ?? 1));
    img = sharp(await img.extract({ left: 0, top, width: m.width, height }).toBuffer());
  }
  const trimmed = await img.trim({ threshold: 12 }).toBuffer();
  const inner = Math.round(size * 0.92); // small white margin around the product
  const fitted = await sharp(trimmed).resize(inner, inner, { fit: 'inside', withoutEnlargement: false }).toBuffer();
  return sharp({ create: { width: size, height: size, channels: 3, background: '#ffffff' } })
    .composite([{ input: fitted, gravity: 'center' }]).webp({ quality, effort: 6, smartSubsample: true }).toBuffer();
}

let done = 0, total = 0;
for (const p of products) {
  const e = M.images[p.slug];
  if (!e) { console.log('NO PHOTO  ', p.slug); continue; }
  const lg = path.join(outDir, `${p.slug}.webp`), th = path.join(outDir, `${p.slug}-thumb.webp`), hx = path.join(outDir, `${p.slug}-${hero}.webp`);
  const redo = args.force || (only ? only.has(p.slug) : !(fs.existsSync(lg) && fs.existsSync(th) && fs.existsSync(hx)));
  if (redo) {
    try {
      const buf = await original(p.slug, e.image);
      fs.writeFileSync(lg, await square(buf, e.crop, large, 62));
      fs.writeFileSync(th, await square(buf, e.crop, thumb, 70));
      fs.writeFileSync(hx, await square(buf, e.crop, hero, 60));
      done++;
    } catch (err) { console.log('FAILED    ', p.slug, String(err.message || err)); continue; }
  }
  total += fs.statSync(lg).size + fs.statSync(th).size + fs.statSync(hx).size;
}
for (const s of Object.keys(M.images)) if (!products.some((p) => p.slug === s)) console.log('UNKNOWN SLUG in manifest:', s);
console.log(`${done} processed; ${Object.keys(M.images).length}/${products.length} products have a photo; ${(total / 1024).toFixed(0)} KB total`);
