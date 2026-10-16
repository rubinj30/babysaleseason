#!/usr/bin/env node
// Takes screenshots of key pages from a running local server (npm run start).
// Uses system Chrome if present (no browser download needed).
import { chromium } from 'playwright';
import fs from 'node:fs';
const base = process.env.BASE_URL || 'http://127.0.0.1:8788';
const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
const shots = [
  ['home', '/'],
  ['product-uppababy-vista-v3', '/strollers/uppababy-vista-v3'],
  ['product-happiest-baby-snoo', '/sleep/happiest-baby-snoo'],
  ['calendar', '/sales-calendar'],
  ['category-feeding', '/feeding'],
];
for (const [name, path] of shots) {
  for (const [vp, size] of [['desktop', { width: 1366, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
    if (vp === 'mobile' && !['home', 'product-uppababy-vista-v3'].includes(name)) continue;
    const page = await browser.newPage({ viewport: size, deviceScaleFactor: vp === 'mobile' ? 2 : 1 });
    await page.goto(base + path, { waitUntil: 'networkidle' });
    const file = `${process.env.SHOTS_DIR || "screenshots"}/${name}${vp === 'mobile' ? '-mobile' : ''}.png`;
    await page.screenshot({ path: file, fullPage: true });
    console.log('saved', file);
    await page.close();
  }
}
await browser.close();
