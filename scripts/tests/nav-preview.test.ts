// Run: npm test
// Preview nav is ?nav_preview=new only. Param propagates on internal links, never onto /go or retailers.
// Canonical URLs omit it. Preview HTML responses are noindex and no-store.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { amazonPlain, goLink } from '../../src/lib/links';
import {
  applyNavPreview,
  canonicalUrl,
  clientScript,
  isInternalPageLink,
  isNavPreviewOff,
  isNavPreviewOn,
  previewAssetHeaders,
  previewCriticalCss,
} from '../../src/lib/nav-preview';
import worker from '../../worker/index';

const BASE = 'https://babysaleseason.com/strollers/stokke-yoyo3?nav_preview=new';
const cases: [string, string, string][] = [
  ['/sales-calendar', BASE, '/sales-calendar?nav_preview=new'],
  ['/brands', BASE, '/brands?nav_preview=new'],
  ['/plan', BASE, '/plan?nav_preview=new'],
  ['/black-friday-baby-gear', BASE, '/black-friday-baby-gear?nav_preview=new'],
  ['/newsletter?due=2026-06&stage=expecting', BASE, '/newsletter?due=2026-06&stage=expecting&nav_preview=new'],
  ['/search?q=a%20b&x=1#top', BASE, '/search?q=a%20b&x=1&nav_preview=new#top'],
  ['/plan#due', BASE, '/plan?nav_preview=new#due'],
  ['#good-deals', BASE, '#good-deals'],
  ['?nav_preview=current', BASE, '?nav_preview=current'],
  ['/?nav_preview=off', BASE, '/?nav_preview=off'],
  ['/brands?nav_preview=new', BASE, '/brands?nav_preview=new'],
  ['mailto:hello@babysaleseason.com', BASE, 'mailto:hello@babysaleseason.com'],
  ['https://www.pinterest.com/babysaleseason/', BASE, 'https://www.pinterest.com/babysaleseason/'],
  ['https://www.babysaleseason.com/brands#list', BASE, 'https://www.babysaleseason.com/brands?nav_preview=new#list'],
  ['https://preview.babysaleseason.pages.dev/brands', 'https://babysaleseason.com/', 'https://preview.babysaleseason.pages.dev/brands'],
];

for (const [href, base, expected] of cases) {
  assert.equal(applyNavPreview(href, base), expected, href);
}

const go = goLink('https://www.stokke.com/USA/en-us/strollers/yoyo.html', { store: 'brand', id: 'stokke-yoyo3', page: '/strollers/stokke-yoyo3' });
assert.equal(applyNavPreview(go, BASE), go, 'do not rewrite /go');
assert.equal(isInternalPageLink(go, BASE), false);
const dest = new URL(new URL(go, 'https://babysaleseason.com').searchParams.get('to')!);
assert.equal(dest.searchParams.has('nav_preview'), false);
assert.equal(dest.hostname, 'www.stokke.com');

const amazon = amazonPlain('https://www.amazon.com/dp/B00TEST?th=1');
assert.equal(new URL(amazon).searchParams.get('tag'), null);
assert.equal(new URL(amazon).searchParams.has('nav_preview'), false);
const amazonGo = goLink(amazon, { store: 'amazon', id: 'demo', page: '/strollers/stokke-yoyo3' });
assert.equal(applyNavPreview(amazonGo, BASE), amazonGo, 'do not rewrite Amazon /go links');
assert.equal(isInternalPageLink(amazonGo, BASE), false);
assert.equal(new URL(amazonGo, 'https://babysaleseason.com').searchParams.get('to'), amazon);

assert.equal(applyNavPreview('/e', BASE), '/e');
assert.equal(applyNavPreview('/api/subscribe', BASE), '/api/subscribe');
assert.equal(applyNavPreview('/strollers', 'https://name.babysaleseason.pages.dev/sales-calendar?nav_preview=new'), '/strollers?nav_preview=new');

assert.equal(isNavPreviewOn('?nav_preview=new'), true);
assert.equal(isNavPreviewOn('?nav_preview=current'), false);
assert.equal(isNavPreviewOn('?nav_preview=off'), false);
assert.equal(isNavPreviewOn(''), false);
assert.equal(isNavPreviewOn('?nav_preview=foo'), false);
assert.equal(isNavPreviewOff('?nav_preview=current'), true);
assert.equal(isNavPreviewOff('?nav_preview=off'), true);
assert.equal(isNavPreviewOff('?nav_preview=new'), false);

assert.equal(canonicalUrl('/about.html'), 'https://babysaleseason.com/about');
assert.equal(canonicalUrl('/index.html'), 'https://babysaleseason.com/');
assert.equal(canonicalUrl('/'), 'https://babysaleseason.com/');
assert.equal(canonicalUrl('/foo/index.html'), 'https://babysaleseason.com/foo');
assert.equal(canonicalUrl('/strollers/uppababy-vista-v3.html'), 'https://babysaleseason.com/strollers/uppababy-vista-v3');
assert.equal(canonicalUrl('/strollers?nav_preview=new'), 'https://babysaleseason.com/strollers');
assert.equal(canonicalUrl('/strollers/?nav_preview=new#x'), 'https://babysaleseason.com/strollers');
assert.equal(canonicalUrl('/sales-calendar', 'https://babysaleseason.com'), 'https://babysaleseason.com/sales-calendar');
assert.ok(!canonicalUrl('/?nav_preview=new').includes('nav_preview'));

const htmlHeaders = (search: string) => previewAssetHeaders(new URL('https://babysaleseason.com/' + search), 'text/html; charset=utf-8');
assert.deepEqual(htmlHeaders('?nav_preview=new'), { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' });
assert.deepEqual(htmlHeaders('?nav_preview=current'), { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' });
assert.deepEqual(htmlHeaders('?nav_preview=off'), { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' });
assert.deepEqual(htmlHeaders(''), {});
assert.deepEqual(previewAssetHeaders(new URL('https://babysaleseason.com/app.css?nav_preview=new'), 'text/css'), {});

assert.match(previewCriticalCss, /\.nav-preview-only\{display:none!important\}/);
assert.match(previewCriticalCss, /@media \(max-width:767px\)\{html\.nav-preview \.nav-current\{display:none!important\}\}/);
assert.doesNotMatch(previewCriticalCss, /(^|})html\.nav-preview \.nav-current\{display:none!important\}/);
assert.match(previewCriticalCss, /html\.nav-preview \.nav-preview-header\{display:block!important\}/);
assert.match(previewCriticalCss, /@media \(min-width:768px\)\{html\.nav-preview \.nav-preview-header\{display:none!important\}\}/);

const base = fs.readFileSync('src/layouts/Base.astro', 'utf8');
const currentHeader = base.slice(base.indexOf('<header class="nav-current'), base.indexOf('</header>') + '</header>'.length);
const previewHeader = base.slice(base.indexOf('<header class="nav-preview-header'), base.indexOf('</header>', base.indexOf('nav-preview-header')) + '</header>'.length);
assert.match(currentHeader, /href="\/newsletter"[^>]*>Weekly email<\/a>/);
assert.match(currentHeader, /aria-label="Main mobile"/);
assert.match(currentHeader, /href=\{FIRST_GIFTS\.path\}[^>]*>Growing with baby<\/a>/);
const mobileNav = currentHeader.slice(currentHeader.indexOf('aria-label="Main mobile"'));
assert.match(mobileNav, /CATEGORIES\.map[\s\S]*?Growing with baby<\/a>/, 'gifts link sits after the category links at the end of the mobile scroll nav');
const deskNav = currentHeader.slice(currentHeader.indexOf('aria-label="Main"'), currentHeader.indexOf('aria-label="Main mobile"'));
assert.match(deskNav, /href="\/brands"[\s\S]*?>Brands<\/a>\s*<a href=\{FIRST_GIFTS\.path\}[\s\S]*?>Growing with baby<\/a>/, 'gifts link sits after Brands and before Shop by category in the desktop nav');

assert.doesNotMatch(currentHeader, /nav-preview-toggle|All \{CATEGORIES/);
assert.match(previewHeader, /href="\/newsletter"[^>]*>Weekly email<\/a>/);
assert.match(previewHeader, /id="nav-preview-toggle"/);
assert.match(previewHeader, />Categories</);
assert.match(previewHeader, /All \{CATEGORIES\.length\}/);
assert.equal(previewHeader.includes('Weekly email') && previewHeader.indexOf('Weekly email') < previewHeader.indexOf('nav-preview-toggle'), true, 'email is row 1, categories is row 2');
const script = clientScript();
assert.doesNotMatch(script, /localStorage|sessionStorage|document\.cookie|posthog|experiment/i);
assert.match(script, /noindex/);
assert.match(script, /nav_preview/);

type Link = { href: string; getAttribute(name: string): string | null; setAttribute(name: string, value: string): void; closest(sel: string): Link | null };
type Meta = { name?: string; content?: string; setAttribute(name: string, value: string): void };
const metaEl = (): Meta => {
  const bag: Record<string, string> = {};
  return {
    get name() { return bag.name; },
    get content() { return bag.content; },
    setAttribute(name, value) { bag[name] = value; },
  };
};
function runClient(search: string, hrefs: string[]) {
  const links: Link[] = hrefs.map((href) => ({
    href,
    getAttribute(name: string) { return name === 'href' ? this.href : null; },
    setAttribute(name: string, value: string) { if (name === 'href') this.href = value; },
    closest(sel: string) { return sel === 'a[href]' ? this : null; },
  }));
  const listeners: Record<string, Array<(event?: unknown) => void>> = {};
  const head: Meta[] = [];
  const classes = new Set<string>();
  const document = {
    documentElement: { classList: { add: (c: string) => classes.add(c), contains: (c: string) => classes.has(c) } },
    head: { appendChild: (el: Meta) => head.push(el) },
    readyState: 'loading',
    addEventListener: (type: string, fn: (event?: unknown) => void) => { (listeners[type] ||= []).push(fn); },
    querySelectorAll: () => links,
    getElementById: () => null,
    createElement: () => metaEl(),
  };
  const location = { href: 'https://babysaleseason.com/strollers' + search, search };
  vm.runInNewContext(script, { document, location, URL, URLSearchParams, window: { scrollTo() {} } });
  return { links, head, classes, listeners };
}

const preview = runClient('?nav_preview=new&utm=reddit', cases.map(([href]) => href));
assert.ok(preview.classes.has('nav-preview'));
assert.equal(preview.head.some((m) => m.name === 'robots' && m.content === 'noindex'), true);
for (const fn of preview.listeners.DOMContentLoaded) fn();
preview.links.forEach((link, i) => assert.equal(link.href, cases[i][2], 'client ' + cases[i][0]));

const early = runClient('?nav_preview=new', ['/carriers']);
assert.equal(early.links[0].href, '/carriers');
let prevented = false;
early.listeners.click[0]({ target: early.links[0], preventDefault() { prevented = true; } });
assert.equal(prevented, false, 'preview click rewrite must not cancel navigation');
assert.equal(early.links[0].href, '/carriers?nav_preview=new');
for (const fn of early.listeners.DOMContentLoaded) fn();
assert.equal(early.links[0].href, '/carriers?nav_preview=new');

const exit = runClient('?nav_preview=current', ['/strollers', go, amazon]);
assert.equal(exit.classes.has('nav-preview'), false);
assert.equal(exit.head.some((m) => m.content === 'noindex'), true);
assert.deepEqual(exit.links.map((l) => l.href), ['/strollers', go, amazon]);

const plain = runClient('', ['/strollers', go]);
assert.equal(plain.classes.has('nav-preview'), false);
assert.equal(plain.head.length, 0);
assert.equal(plain.listeners.click, undefined);
assert.deepEqual(plain.links.map((l) => l.href), ['/strollers', go]);

const ctx = { waitUntil() {} };
const html = '<!doctype html><title>BabySaleSeason</title><a href="/strollers">Strollers</a>';
async function asset(search: string, contentType: string, body: string, cache: string) {
  const env = { ASSETS: { fetch: async () => new Response(body, { headers: { 'content-type': contentType, 'cache-control': cache } }) } };
  return worker.fetch(new Request('https://babysaleseason.com/' + search), env as never, ctx as never);
}
const previewRes = await asset('?nav_preview=new', 'text/html; charset=utf-8', html, 'public, max-age=0, must-revalidate');
assert.equal(previewRes.headers.get('x-robots-tag'), 'noindex');
assert.equal(previewRes.headers.get('cache-control'), 'private, no-store');
assert.equal(await previewRes.text(), html);
const cleanRes = await asset('', 'text/html; charset=utf-8', html, 'public, max-age=0, must-revalidate');
assert.equal(cleanRes.headers.get('x-robots-tag'), null);
assert.equal(cleanRes.headers.get('cache-control'), 'public, max-age=0, must-revalidate');
assert.equal(await cleanRes.text(), html);
const cssRes = await asset('app.css?nav_preview=new', 'text/css; charset=utf-8', 'body{}', 'public, max-age=0, must-revalidate');
assert.equal(cssRes.headers.get('x-robots-tag'), null);
assert.equal(cssRes.headers.get('cache-control'), 'public, max-age=0, must-revalidate');

assert.match(fs.readFileSync('scripts/make-embedded-worker.mjs', 'utf8'), /previewAssetHeaders/);
assert.match(fs.readFileSync('worker/index.ts', 'utf8'), /previewAssetHeaders/);

if (fs.existsSync('dist/index.html')) {
  const page = fs.readFileSync('dist/index.html', 'utf8');
  const canonical = (page.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  assert.ok(canonical, 'built home has a canonical');
  assert.equal(new URL(canonical).search, '');
  assert.ok(!canonical.includes('nav_preview'));
  assert.doesNotMatch(page, /<meta name="robots" content="[^"]*noindex/);
  assert.equal((page.match(/<h1[\s>]/g) || []).length, 1);
  const inline = [...page.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)].map((m) => m[1]).find((s) => s.includes('nav-preview-toggle'));
  assert.match(page, /nav-preview-header[\s\S]*Weekly email[\s\S]*id="nav-preview-toggle"[\s\S]*All 7/);
  assert.match(page, /class="nav-current[\s\S]*?Weekly email/);
  assert.ok(inline, 'built home inlines the preview boot script');
  assert.doesNotMatch(inline!, /&amp;|&lt;/);
  const built = runBuilt(inline!, '?nav_preview=new', ['/strollers', go, amazon]);
  assert.equal(built.links[0].href, '/strollers?nav_preview=new');
  assert.equal(built.links[1].href, go);
  assert.equal(built.links[2].href, amazon);
  assert.ok(built.classes.has('nav-preview'));
}

function runBuilt(source: string, search: string, hrefs: string[]) {
  const links: Link[] = hrefs.map((href) => ({
    href,
    getAttribute(name: string) { return name === 'href' ? this.href : null; },
    setAttribute(name: string, value: string) { if (name === 'href') this.href = value; },
    closest(sel: string) { return sel === 'a[href]' ? this : null; },
  }));
  const head: Meta[] = [];
  const classes = new Set<string>();
  const listeners: Record<string, Array<() => void>> = {};
  const document = {
    documentElement: { classList: { add: (c: string) => classes.add(c), contains: (c: string) => classes.has(c) } },
    head: { appendChild: (el: Meta) => head.push(el) },
    readyState: 'complete',
    addEventListener: (type: string, fn: () => void) => { (listeners[type] ||= []).push(fn); },
    querySelectorAll: () => links,
    getElementById: () => null,
    createElement: () => metaEl(),
  };
  vm.runInNewContext(source, { document, location: { href: 'https://babysaleseason.com/' + search, search }, URL, URLSearchParams, window: { scrollTo() {} } });
  return { links, classes };
}

console.log('nav-preview: all tests passed');
