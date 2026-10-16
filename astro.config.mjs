// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

// Fully static: every page is prerendered to ./dist. The newsletter signup (/api/subscribe) is a
// Cloudflare Worker route (worker/index.ts) that sits in front of the static assets.
// SITE_URL (build-time) controls canonical URLs, sitemap and robots.txt.
export default defineConfig({
  site: process.env.SITE_URL || 'https://babysaleseason.com',
  output: 'static',
  trailingSlash: 'never',
  build: { format: 'file' }, // /strollers/uppababy-vista-v3.html, served at /strollers/uppababy-vista-v3
  integrations: [
    sitemap({ filter: (page) => !page.includes('/api/') && !page.includes('/newsletter/thanks') }),
  ],
  // Cast: @tailwindcss/vite pulls a newer vite than astro bundles; types differ, runtime is fine.
  vite: { plugins: [/** @type {any} */ (tailwindcss())] },
});
