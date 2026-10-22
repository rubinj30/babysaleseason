// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

// <lastmod> for the sitemap. Data-driven pages (prices, verdicts, sale dates) change when the data does,
// so they get the date of the newest price snapshot. Static text pages get their last git commit date.
const latestDataDate = (() => {
  try {
    const lines = fs.readFileSync('data/price-snapshots.jsonl', 'utf8').trim().split('\n');
    return lines.reduce((m, l) => { const d = JSON.parse(l).date; return d > m ? d : m; }, '');
  } catch { return ''; }
})() || new Date().toISOString().slice(0, 10);
/** @param {string} file */
const gitDate = (file) => {
  try { return execFileSync('git', ['log', '-1', '--format=%cs', '--', file], { encoding: 'utf8' }).trim() || latestDataDate; } catch { return latestDataDate; }
};
const STATIC_PAGES = { '/privacy': 'src/pages/privacy.astro', '/disclosure': 'src/pages/disclosure.astro', '/newsletter': 'src/pages/newsletter/index.astro' };
const staticDates = Object.fromEntries(Object.entries(STATIC_PAGES).map(([k, f]) => [k, gitDate(f)]));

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
      filter: (page) => !page.includes('/api/') && !page.includes('/newsletter/thanks') && !page.includes('/404'),
      serialize(item) {
        const path = new URL(item.url).pathname.replace(/\/$/, '') || '/';
        item.lastmod = staticDates[path] ?? latestDataDate;
        return item;
      },
    }),
  ],
  // Cast: @tailwindcss/vite pulls a newer vite than astro bundles; types differ, runtime is fine.
  vite: { plugins: [/** @type {any} */ (tailwindcss())] },
});
