#!/usr/bin/env node
// Screenshots for the due-date feature. Needs `npm run preview` running.
// Sample: due March 2027 (about 5 months after Oct 16, 2026).
import { chromium } from 'playwright';
import fs from 'node:fs';
const base = process.env.BASE_URL || 'http://127.0.0.1:8788';
const due = process.env.DUE || '2027-03';
const dir = 'screenshots/due-date';
fs.mkdirSync(dir, { recursive: true });
const exe = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
const VPS = { desktop: { viewport: { width: 1366, height: 900 }, deviceScaleFactor: 1 }, mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
for (const [vp, opts] of Object.entries(VPS)) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  // 1. /plan with a sample due date (full page)
  await page.goto(`${base}/plan?due=${due}&stage=expecting`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#plan-out ol li');
  await page.screenshot({ path: `${dir}/plan-${vp}.png`, fullPage: true });
  // and the top of it (what you see first)
  await page.screenshot({ path: `${dir}/plan-top-${vp}.png` });

  // 2. home entry point (scroll to it, viewport shot)
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  const entry = page.locator('a[href="/plan"].card');
  await entry.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -120));
  await page.screenshot({ path: `${dir}/home-entry-${vp}.png` });

  // 3. signup with the new field opened (prefilled from the plan link)
  await page.goto(`${base}/newsletter?due=${due}&stage=expecting`, { waitUntil: 'networkidle' });
  await page.fill('input[name=email]', 'you@example.com');
  await page.screenshot({ path: `${dir}/signup-${vp}.png`, fullPage: vp === 'mobile' });

  // 3b. the field closed (default state, how forms look for everyone else)
  await page.goto(`${base}/newsletter`, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.screenshot({ path: `${dir}/signup-closed-${vp}.png` });

  console.log(vp, errors.length ? 'ERRORS: ' + errors.join(' | ') : 'no console errors');
  await ctx.close();
}
await browser.close();
