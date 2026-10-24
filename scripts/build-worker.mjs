// Bundles worker/index.ts into dist/_worker.js (Cloudflare Pages "advanced mode") and writes
// dist/_routes.json so the Worker only runs for /api/*, /go and /e. Static pages never touch the Worker.
import { build } from 'esbuild';
import fs from 'node:fs';
await build({ entryPoints: ['worker/index.ts'], bundle: true, format: 'esm', target: 'es2022', platform: 'neutral', outfile: 'dist/_worker.js', minify: false, legalComments: 'none' });
fs.writeFileSync('dist/_routes.json', JSON.stringify({ version: 1, include: ['/api/*', '/go', '/e'], exclude: [] }, null, 2));
console.log('built dist/_worker.js + dist/_routes.json');
