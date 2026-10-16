// Builds a self-contained JS payload for deploying ./dist via the Cloudflare API (Pages direct upload)
// when wrangler can't be used. Normal path: `npm run deploy`.
import fs from 'node:fs'; import path from 'node:path';
import { hash } from 'blake3-wasm';
const mime = { html:'text/html', css:'text/css', js:'application/javascript', svg:'image/svg+xml', xml:'application/xml', txt:'text/plain', json:'application/json', png:'image/png', ico:'image/x-icon', webp:'image/webp', woff2:'font/woff2' };
const special = new Set(['_worker.js','_routes.json','_headers','_redirects']);
const walk = (d) => fs.readdirSync(d,{withFileTypes:true}).flatMap(e => e.isDirectory()? walk(path.join(d,e.name)) : [path.join(d,e.name)]);
const files = []; const manifest = {}; const extra = {};
for (const f of walk('dist')) {
  const rel = path.relative('dist', f).split(path.sep).join('/');
  if (special.has(rel)) { extra[rel] = fs.readFileSync(f,'utf8'); continue; }
  const b64 = fs.readFileSync(f).toString('base64'); const ext = path.extname(f).slice(1);
  const h = hash(b64 + ext).toString('hex').slice(0,32);
  manifest['/'+rel] = h; files.push({ key: h, value: b64, metadata: { contentType: mime[ext] || 'application/octet-stream' }, base64: true });
}
const code = `async () => {
  const PROJECT = 'babysaleseason';
  const files = ${JSON.stringify(files)};
  const manifest = ${JSON.stringify(manifest)};
  const extra = ${JSON.stringify(extra)};
  const API = 'https://api.cloudflare.com/client/v4';
  const tok = (await cloudflare.request({ method: 'GET', path: '/accounts/' + accountId + '/pages/projects/' + PROJECT + '/upload-token' })).result.jwt;
  const H = { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' };
  const post = async (p, body) => { const r = await fetch(API + p, { method: 'POST', headers: H, body: JSON.stringify(body) }); const j = await r.json(); if (!j.success) throw new Error(p + ' ' + JSON.stringify(j.errors)); return j.result; };
  const missing = new Set(await post('/pages/assets/check-missing', { hashes: files.map(f => f.key) }));
  const todo = files.filter(f => missing.has(f.key));
  for (let i = 0; i < todo.length; i += 20) await post('/pages/assets/upload', todo.slice(i, i + 20));
  await post('/pages/assets/upsert-hashes', { hashes: files.map(f => f.key) });
  const b = 'BSS' + Date.now(); const parts = [];
  const add = (name, val, ct, filename) => parts.push('--' + b, 'Content-Disposition: form-data; name="' + name + '"' + (filename ? '; filename="' + filename + '"' : ''), ...(ct ? ['Content-Type: ' + ct] : []), '', val);
  add('manifest', JSON.stringify(manifest)); add('branch', 'main');
  if (extra['_worker.js']) add('_worker.js', extra['_worker.js'], 'application/javascript+module', '_worker.js');
  if (extra['_routes.json']) add('_routes.json', extra['_routes.json'], 'application/json', '_routes.json');
  if (extra['_headers']) add('_headers', extra['_headers'], 'text/plain', '_headers');
  parts.push('--' + b + '--', '');
  const d = await cloudflare.request({ method: 'POST', path: '/accounts/' + accountId + '/pages/projects/' + PROJECT + '/deployments', body: parts.join('\\r\\n'), contentType: 'multipart/form-data; boundary=' + b, rawBody: true });
  return { uploaded: todo.length, total: files.length, success: d.success, errors: d.errors, id: d.result && d.result.id, url: d.result && d.result.url, stage: d.result && d.result.latest_stage };
}`;
fs.mkdirSync('.deploy', { recursive: true }); fs.writeFileSync('.deploy/payload.js', code);
console.log('files', files.length, 'payload bytes', code.length, Object.keys(extra));
