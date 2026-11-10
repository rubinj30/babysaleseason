// FALLBACK deploy path, used for the first deploy through the Cloudflare API connector (which can't do
// Pages' JWT asset upload). Bundles every file in ./dist INTO a single _worker.js that serves them
// itself, plus /api/subscribe. Then wraps it in a JS payload for the connector's `execute` tool.
// Normal path is still `npm run deploy` (wrangler pages deploy), which uploads assets the standard way.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import crypto from 'node:crypto'; import { build } from 'esbuild';
import { encodeZ85 } from './lib/z85.mjs';

// Cloudflare MCP `execute` rejects request bodies over this size (seen 2026-11-10).
const MCP_EXECUTE_LIMIT = 4_194_304;
// Slack for the JSON-RPC envelope around the `code` argument.
const PAYLOAD_MAX = MCP_EXECUTE_LIMIT - 16_384;
const mime = { html:'text/html; charset=utf-8', css:'text/css; charset=utf-8', js:'application/javascript; charset=utf-8', svg:'image/svg+xml', xml:'application/xml; charset=utf-8', txt:'text/plain; charset=utf-8', json:'application/json', webp:'image/webp' };
const binary = new Set(['webp']); // stored base64, decoded to bytes when served
const skip = new Set(['_worker.js','_routes.json','_headers','_redirects']);
const walk = (d) => fs.readdirSync(d,{withFileTypes:true}).flatMap(e => e.isDirectory()? walk(path.join(d,e.name)) : [path.join(d,e.name)]);
const files = {};
for (const f of walk('dist')) {
  const rel = path.relative('dist', f).split(path.sep).join('/'); if (skip.has(rel)) continue;
  const ext = path.extname(f).slice(1); if (!mime[ext]) throw new Error('binary/unknown file type, use wrangler: ' + rel);
  // [content type, body, 1 if base64, content hash]. The hash is the ETag and matches the ?v= that src/lib/data.ts puts on image URLs.
  const buf = fs.readFileSync(f), h = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 10);
  files['/' + rel] = binary.has(ext) ? [mime[ext], buf.toString('base64'), 1, h] : [mime[ext], buf.toString('utf8'), 0, h];
}
// Early Hints: a `Link` header per HTML page, derived from that page's own HTML so it never goes stale. Cloudflare sends
// preload/preconnect Link headers of 200 HTML responses as a 103 before the page. Kept small: the stylesheet(s),
// the fetchpriority=high hero <img> (only without srcset, see below), and a preconnect to third-party script origins.
const attr = (tag, name) => { const m = tag.match(new RegExp('\\s' + name + '="([^"]*)"')); return m ? m[1].replace(/&amp;/g, '&') : null; };
const linkHeader = (html) => {
  const out = [];
  for (const t of html.match(/<link\b[^>]*>/g) || []) if (attr(t, 'rel') === 'stylesheet' && attr(t, 'href')?.startsWith('/')) out.push(`<${attr(t, 'href')}>; rel=preload; as=style`);
  // Hero image: only when its <img> has no srcset. Cloudflare re-serializes Link params for the 103 WITHOUT quotes, so a
  // quoted imagesrcset/imagesizes (which contain commas) gets split into broken links (seen in prod 2026-11-05), and preloading
  // just the src would double-download on hi-DPI screens where the srcset picks the 720 variant.
  const hero = (html.match(/<img\b[^>]*>/g) || []).find((t) => attr(t, 'fetchpriority') === 'high' && attr(t, 'src')?.startsWith('/'));
  if (hero && !attr(hero, 'srcset')) out.push(`<${attr(hero, 'src')}>; rel=preload; as=image; fetchpriority=high`);
  const origins = new Set();
  for (const t of html.match(/<script\b[^>]*>/g) || []) { const src = attr(t, 'src'); if (src?.startsWith('https://')) origins.add(new URL(src).origin); }
  for (const o of origins) out.push(`<${o}>; rel=preconnect`);
  return out.join(', ');
};
const links = {};
for (const [k, v] of Object.entries(files)) if (k.endsWith('.html')) { const l = linkHeader(v[1]); if (l) links[k] = l; }
// Exact-path rules from dist/_redirects ("/from /to [status]"), e.g. retired products -> replacement.
const redirects = {};
if (fs.existsSync('dist/_redirects')) for (const line of fs.readFileSync('dist/_redirects', 'utf8').split('\n')) {
  const t = line.replace(/#.*/, '').trim().split(/\s+/); if (t.length < 2 || !t[0].startsWith('/')) continue;
  if (/[*:]/.test(t[0])) throw new Error('only exact-path _redirects rules are supported here: ' + line);
  redirects[t[0]] = [t[1], Number(t[2] || 301)];
}
fs.mkdirSync('.deploy', { recursive: true });
fs.writeFileSync('.deploy/files.json', JSON.stringify(files));
// Files ship gzipped + Z85 (decompressed once per isolate on its first request).
// Z85 is 5 chars per 4 bytes and needs no JS/JSON escaping, so the execute payload
// stays under the connector's 4 MiB request limit (base64 of the same gzip does not).
const gz = zlib.gzipSync(JSON.stringify(files), { level: 9 });
const packed = encodeZ85(gz);
if (/["\\\x00-\x1f]/.test(packed.encoded)) throw new Error('z85 output is not JS-string-safe');
fs.writeFileSync('.deploy/files.gz', gz);
fs.writeFileSync('.deploy/files.gz.z85', packed.encoded);
fs.writeFileSync('.deploy/entry.ts', `
import { handleSubscribe, handleGo, handleBeacon, type Env } from '../worker/index';
import { previewAssetHeaders } from '../src/lib/nav-preview';
import { decodeZ85 } from '../scripts/lib/z85.mjs';
import GZ from './files.gz.z85';
let F: Record<string, [string, string, number, string]>;
async function loadFiles() {
  const bin = decodeZ85(GZ as unknown as string, ${packed.length});
  return (await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).json()) as Record<string, [string, string, number, string]>;
}
const R: Record<string, [string, number]> = ${JSON.stringify(redirects)};
// Early Hints Link header per HTML file (see linkHeader() in make-embedded-worker.mjs)
const L: Record<string, string> = ${JSON.stringify(links)};
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'X-Frame-Options': 'DENY' };
function serve(req: Request, key: string, status: number, head: boolean, noindex = false) {
  const [ct, text, bin, hash] = F[key];
  // Text (HTML/CSS/JS/...) gets a WEAK ETag: Cloudflare compresses these on the fly and drops a strong ETag when it does
  // (seen in prod 2026-11-05: no etag on HTML or CSS, while uncompressed webp kept its strong one). Weak survives and still
  // gets 304s. Still a content hash computed at build time. Binary images keep the strong ETag.
  const etag = (bin ? '"' : 'W/"') + hash + '"';
  // Hashed URLs never change: /_astro/* (Astro's own file names) and images requested with their current ?v=<hash>.
  const immutable = key.startsWith('/_astro/') || (key.startsWith('/images/') && new URL(req.url).searchParams.get('v') === hash);
  const headers = { 'content-type': ct, 'cache-control': immutable ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate', etag, ...SEC, ...(noindex ? { 'X-Robots-Tag': 'noindex' } : {}), ...(status === 200 && L[key] ? { link: L[key] } : {}) };
  // ?nav_preview= is not a public URL. Don't cache it (a stored noindex response must not be reused for the clean URL) and don't index it.
  const preview = previewAssetHeaders(new URL(req.url), ct);
  if (preview['cache-control']) headers['cache-control'] = preview['cache-control'];
  if (preview['x-robots-tag']) headers['X-Robots-Tag'] = preview['x-robots-tag'];
  if (status === 200 && (req.headers.get('if-none-match') || '').split(/\\s*,\\s*/).some((t) => t.replace(/^W\\//, '') === etag.replace(/^W\\//, ''))) return new Response(null, { status: 304, headers });
  const body = bin ? Uint8Array.from(atob(text), (c) => c.charCodeAt(0)) : text;
  return new Response(head ? null : body, { status, headers });
}
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (!F) F = await loadFiles();
    const url = new URL(request.url);
    if (url.pathname === '/api/subscribe') return handleSubscribe(request, env, ctx);
    if (url.pathname === '/go') return handleGo(request, env, ctx);
    if (url.pathname === '/e') return handleBeacon(request, env, ctx);
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
    const head = request.method === 'HEAD';
    // Preview deployments (<hash>.babysaleseason.pages.dev, <branch>.babysaleseason.pages.dev) stay out of search engines
    const ni = url.hostname !== 'babysaleseason.com' && url.hostname !== 'babysaleseason.pages.dev';
    let p = decodeURIComponent(url.pathname);
    const redirect = (to: string) => Response.redirect(url.origin + to + url.search, 308);
    if (p.endsWith('/index.html')) return redirect(p.slice(0, -10) || '/');
    if (p.endsWith('.html')) return redirect(p.slice(0, -5));
    if (p.length > 1 && p.endsWith('/')) return redirect(p.replace(/\\/+$/, ''));
    if (R[p]) return Response.redirect(url.origin + R[p][0] + url.search, R[p][1]);
    if (p === '/') return serve(request, '/index.html', 200, head, ni);
    if (F[p]) return serve(request, p, 200, head, ni);
    if (F[p + '.html']) return serve(request, p + '.html', 200, head, ni);
    if (F[p + '/index.html']) return serve(request, p + '/index.html', 200, head, ni);
    return serve(request, '/404.html', 404, head, ni);
  },
};
`);
await build({ entryPoints: ['.deploy/entry.ts'], bundle: true, format: 'esm', target: 'es2022', platform: 'neutral', outfile: '.deploy/_worker.js', legalComments: 'none', minify: true, loader: { '.z85': 'text' } });
const worker = fs.readFileSync('.deploy/_worker.js', 'utf8');
const BRANCH_ = process.env.BRANCH || 'main';
const code = `async () => {
  const BRANCH = ${JSON.stringify(BRANCH_)};
  const worker = ${JSON.stringify(worker)};
  const b = 'BSS' + Date.now(); const parts = [];
  const add = (name, val, ct, filename) => parts.push('--' + b, 'Content-Disposition: form-data; name="' + name + '"' + (filename ? '; filename="' + filename + '"' : ''), ...(ct ? ['Content-Type: ' + ct] : []), '', val);
  add('manifest', '{}'); add('branch', BRANCH); add('commit_message', 'BabySaleSeason (embedded-assets worker via API), branch ' + BRANCH);
  add('_worker.js', worker, 'application/javascript+module', '_worker.js');
  parts.push('--' + b + '--', '');
  const d = await cloudflare.request({ method: 'POST', path: '/accounts/' + accountId + '/pages/projects/babysaleseason/deployments', body: parts.join('\\r\\n'), contentType: 'multipart/form-data; boundary=' + b, rawBody: true });
  return { success: d.success, errors: d.errors, id: d.result && d.result.id, url: d.result && d.result.url, aliases: d.result && d.result.aliases, stage: d.result && d.result.latest_stage };
}`;
fs.writeFileSync('.deploy/payload-embedded.js', code);
const payloadBytes = Buffer.byteLength(code);
const headroom = MCP_EXECUTE_LIMIT - payloadBytes;
console.log('files', Object.keys(files).length, 'gzip bytes', gz.length, 'worker bytes', worker.length, 'payload bytes', payloadBytes, 'limit', MCP_EXECUTE_LIMIT, 'headroom', headroom);
if (payloadBytes > PAYLOAD_MAX) {
  throw new Error('embedded payload is ' + payloadBytes + ' bytes; must stay at or under ' + PAYLOAD_MAX + ' (MCP execute limit ' + MCP_EXECUTE_LIMIT + ' minus envelope slack). gzip+Z85 is already in use; trim assets or switch to wrangler pages deploy.');
}
