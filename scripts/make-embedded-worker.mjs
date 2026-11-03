// FALLBACK deploy path, used for the first deploy through the Cloudflare API connector (which can't do
// Pages' JWT asset upload). Bundles every file in ./dist INTO a single _worker.js that serves them
// itself, plus /api/subscribe. Then wraps it in a JS payload for the connector's `execute` tool.
// Normal path is still `npm run deploy` (wrangler pages deploy), which uploads assets the standard way.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { build } from 'esbuild';
import { checkDir, findAmazonAffiliate } from './check-no-amazon-affiliate.mjs';
// Refuse to package a site with Amazon affiliate links (see scripts/check-no-amazon-affiliate.mjs).
{ const bad = checkDir('dist'); if (bad.length) throw new Error(`Amazon affiliate link(s) in dist/, not deploying: ${bad.slice(0, 5).map((b) => b.file + ': ' + b.sample).join(' | ')}`); }
const mime = { html:'text/html; charset=utf-8', css:'text/css; charset=utf-8', js:'application/javascript; charset=utf-8', svg:'image/svg+xml', xml:'application/xml; charset=utf-8', txt:'text/plain; charset=utf-8', json:'application/json' };
const skip = new Set(['_worker.js','_routes.json','_headers','_redirects']);
const walk = (d) => fs.readdirSync(d,{withFileTypes:true}).flatMap(e => e.isDirectory()? walk(path.join(d,e.name)) : [path.join(d,e.name)]);
const files = {};
for (const f of walk('dist')) {
  const rel = path.relative('dist', f).split(path.sep).join('/'); if (skip.has(rel)) continue;
  const ext = path.extname(f).slice(1); if (!mime[ext]) throw new Error('binary/unknown file type, use wrangler: ' + rel);
  files['/' + rel] = [mime[ext], fs.readFileSync(f, 'utf8')];
}
// Exact-path rules from dist/_redirects ("/from /to [status]"), e.g. retired products -> replacement.
const redirects = {};
if (fs.existsSync('dist/_redirects')) for (const line of fs.readFileSync('dist/_redirects', 'utf8').split('\n')) {
  const t = line.replace(/#.*/, '').trim().split(/\s+/); if (t.length < 2 || !t[0].startsWith('/')) continue;
  if (/[*:]/.test(t[0])) throw new Error('only exact-path _redirects rules are supported here: ' + line);
  redirects[t[0]] = [t[1], Number(t[2] || 301)];
}
fs.mkdirSync('.deploy', { recursive: true });
fs.writeFileSync('.deploy/files.json', JSON.stringify(files));
// Files ship gzipped + base64 (decompressed once per isolate on its first request): keeps the payload well under the
// connector's 4 MB request limit, which the raw JSON (escaped twice on the way) had reached.
fs.writeFileSync('.deploy/files.gz.b64', zlib.gzipSync(JSON.stringify(files), { level: 9 }).toString('base64'));
fs.writeFileSync('.deploy/entry.ts', `
import { handleSubscribe, handleGo, handleBeacon, handleAlerts, maybeRunAlerts, type Env } from '../worker/index';
import GZ from './files.gz.b64';
let F: Record<string, [string, string]>;
async function loadFiles() {
  const bin = Uint8Array.from(atob(GZ as unknown as string), (c) => c.charCodeAt(0));
  return (await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).json()) as Record<string, [string, string]>;
}
const R: Record<string, [string, number]> = ${JSON.stringify(redirects)};
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'X-Frame-Options': 'DENY' };
function serve(key: string, status: number, head: boolean, noindex = false) {
  const [ct, body] = F[key];
  const cache = key.startsWith('/_astro/') ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate';
  return new Response(head ? null : body, { status, headers: { 'content-type': ct, 'cache-control': cache, ...SEC, ...(noindex ? { 'X-Robots-Tag': 'noindex' } : {}) } });
}
export default {
  async fetch(request: Request, rawEnv: Env, ctx: ExecutionContext): Promise<Response> {
    if (!F) F = await loadFiles();
    const url = new URL(request.url);
    // No asset upload in this deploy path, so ASSETS serves the embedded files (price alerts read /api/alert-prices.json).
    const env = { ...rawEnv, ASSETS: { fetch: async (r: Request | string) => { const k = new URL(typeof r === 'string' ? r : r.url).pathname; return F[k] ? new Response(F[k][1], { headers: { 'content-type': F[k][0] } }) : new Response('Not found', { status: 404 }); } } as unknown as Fetcher } as Env;
    if (url.pathname.startsWith('/api/alerts')) { const r = handleAlerts(request, env, ctx); if (r) return r; }
    if (request.method === 'GET') maybeRunAlerts(env, url.origin, ctx);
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
    if (p === '/') return serve('/index.html', 200, head, ni);
    if (F[p]) return serve(p, 200, head, ni);
    if (F[p + '.html']) return serve(p + '.html', 200, head, ni);
    if (F[p + '/index.html']) return serve(p + '/index.html', 200, head, ni);
    return serve('/404.html', 404, head, ni);
  },
};
`);
await build({ entryPoints: ['.deploy/entry.ts'], bundle: true, format: 'esm', target: 'es2022', platform: 'neutral', outfile: '.deploy/_worker.js', legalComments: 'none', loader: { '.b64': 'text' } });
const worker = fs.readFileSync('.deploy/_worker.js', 'utf8');
if (findAmazonAffiliate(worker).length) throw new Error('Amazon affiliate link in the bundled worker, not deploying');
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
console.log('files', Object.keys(files).length, 'worker bytes', worker.length, 'payload bytes', code.length);
