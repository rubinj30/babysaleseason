// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import fs from 'node:fs';
import { isNoindexPath, RETIRED_PATHS } from './src/config/indexing.mjs';
import { lastmodFor } from './scripts/lastmod.mjs';

// <lastmod> for the sitemap: each page's real last-changed date (scripts/lastmod.mjs), never the build date.
// Pages it doesn't know fall back to the newest price snapshot date.
const latestDataDate = (() => {
  try {
    const lines = fs.readFileSync('data/price-snapshots.jsonl', 'utf8').trim().split('\n');
    return lines.reduce((m, l) => { const d = JSON.parse(l).date; return d > m ? d : m; }, '');
  } catch { return ''; }
})() || new Date().toISOString().slice(0, 10);

// Fully static: every page is prerendered to ./dist. The newsletter signup (/api/subscribe) is a
// Cloudflare Worker route (worker/index.ts) that sits in front of the static assets.
// SITE_URL (build-time) controls canonical URLs, sitemap and robots.txt.
export default defineConfig({
  site: process.env.SITE_URL || 'https://babysaleseason.com',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' }, // /strollers/uppababy-vista-v3.html, served at /strollers/uppababy-vista-v3
  integrations: [
    sitemap({
      filter: (page) => {
        const path = new URL(page).pathname.replace(/\/$/, '') || '/';
        return !page.includes('/api/') && !page.includes('/newsletter/thanks') && !page.includes('/404') && !isNoindexPath(path) && !RETIRED_PATHS.includes(path);
      },
      serialize(item) {
        const path = new URL(item.url).pathname.replace(/\/$/, '') || '/';
        item.lastmod = lastmodFor(path) || latestDataDate;
        return item;
      },
    }),
  ],
  // Cast: @tailwindcss/vite pulls a newer vite than astro bundles; types differ, runtime is fine.
  vite: { plugins: [/** @type {any} */ (tailwindcss())] },
});
