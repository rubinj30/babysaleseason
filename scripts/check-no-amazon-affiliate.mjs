// Guard: no Amazon affiliate links anywhere we publish (owner decision Nov 3, 2026: Amazon's Associates Operating
// Agreement §6(y) bars price tracking/alerts on Associates sites, so the site sends no affiliate traffic to Amazon).
// Fails if any file in the given directory (default dist/) has the old Associates tag, an amazon.com link with a tag /
// affiliate param (raw, HTML-escaped or URL-encoded inside a /go link), or an amzn.to short link.
// Runs in `npm run build` and in scripts/make-embedded-worker.mjs (so the daily refresh deploy can't ship one).
// Usage: node scripts/check-no-amazon-affiliate.mjs [dir]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';

const OLD_TAG = ['babysaleseaso', '20'].join('-'); // built, so this file itself doesn't contain it
const PARAM = /[?&](tag|ascsubtag|linkcode|linkid|creative|creativeasin|camp|asc_campaign|asc_source|asc_refurl)=/i;
const TEXT = /\.(html|js|mjs|json|xml|txt|css|md|svg)$/i;

function decode(s) {
  let out = s.replace(/&amp;/g, '&').replace(/&#38;/g, '&').replace(/\\u0026/g, '&').replace(/\\\//g, '/');
  for (let i = 0; i < 3 && /%(2F|3A|3F|3D|26|25)/i.test(out); i++) out = out.replace(/%(2F|3A|3F|3D|26|25)/gi, (m) => decodeURIComponent(m));
  return out;
}

/** Problems in one text blob: [{ what, sample }] */
export function findAmazonAffiliate(text) {
  const problems = [];
  if (text.includes(OLD_TAG)) problems.push({ what: 'old Amazon Associates tag', sample: OLD_TAG });
  const t = decode(text);
  for (const m of t.matchAll(/(?:https?:)?\/\/(?:[a-z0-9-]+\.)*amazon\.com[^\s"'<>`)\]]*/gi)) {
    if (PARAM.test(m[0])) problems.push({ what: 'tagged Amazon link', sample: m[0].slice(0, 160) });
  }
  for (const m of t.matchAll(/(?:https?:)?\/\/amzn\.(?:to|com)\/[^\s"'<>`)\]]*/gi)) problems.push({ what: 'Amazon short link', sample: m[0].slice(0, 160) });
  return problems;
}

export function checkDir(dir) {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const bad = [];
  for (const f of walk(dir)) {
    if (!TEXT.test(f)) continue;
    for (const p of findAmazonAffiliate(fs.readFileSync(f, 'utf8'))) bad.push({ file: path.relative(dir, f), ...p });
  }
  return bad;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const dir = process.argv[2] || 'dist';
  const bad = checkDir(dir);
  if (bad.length) {
    for (const b of bad.slice(0, 30)) console.error(`  ${b.file}: ${b.what}: ${b.sample}`);
    console.error(`check-no-amazon-affiliate: ${bad.length} Amazon affiliate link(s) in ${dir}/. The site must not link to Amazon with a tag (see src/lib/links.ts).`);
    process.exit(1);
  }
  console.log(`check-no-amazon-affiliate: ${dir}/ clean`);
}
