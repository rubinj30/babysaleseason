// Run: npm test
// PostHog stays in memory: no cookie, no localStorage, no identify, no replay.
import assert from 'node:assert/strict';
import {
  DEFAULT_POSTHOG_HOST,
  DEFAULT_POSTHOG_KEY,
  analyticsAllowed,
  beforeSend,
  navVariant,
  pagePathOnly,
  posthogBootScript,
  posthogInitOptions,
  posthogPrivacyConfig,
  posthogPublicConfig,
  readDoNotTrack,
  retailerClickFromHref,
  shouldCountClick,
  stripUrl,
} from '../../src/lib/analytics';

const cfg = posthogPrivacyConfig;
assert.equal(cfg.persistence, 'memory');
assert.equal(cfg.person_profiles, 'never');
assert.equal(cfg.autocapture, false);
assert.equal(cfg.disable_session_recording, true);
assert.equal(cfg.disable_surveys, true);
assert.equal(cfg.capture_performance, false);
assert.equal(cfg.enable_recording_console_log, false);
assert.equal(cfg.logs.captureConsoleLogs, false);
assert.equal(cfg.capture_exceptions, false);
assert.equal(cfg.respect_dnt, true);
assert.equal(cfg.rageclick, false);
assert.equal(cfg.capture_dead_clicks, false);
assert.equal(cfg.capture_heatmaps, false);
assert.equal(cfg.capture_pageview, false);
assert.equal(cfg.capture_pageleave, false);
assert.equal(cfg.advanced_disable_flags, true);
assert.equal(cfg.mask_all_text, true);
assert.equal(cfg.mask_all_element_attributes, true);
assert.ok(cfg.property_denylist.includes('email'));
assert.ok(cfg.property_denylist.includes('due_date'));
assert.equal(posthogInitOptions(DEFAULT_POSTHOG_HOST).api_host, DEFAULT_POSTHOG_HOST);
assert.equal(posthogInitOptions(DEFAULT_POSTHOG_HOST).persistence, 'memory');
assert.equal(posthogInitOptions(DEFAULT_POSTHOG_HOST).person_profiles, 'never');

assert.equal(DEFAULT_POSTHOG_KEY, 'phc_z7trSVsWrFURGaTwLxDcAER3rynWL3VjdsSREEGQbVeN');
assert.equal(DEFAULT_POSTHOG_HOST, 'https://us.i.posthog.com');
assert.deepEqual(posthogPublicConfig({}), { token: DEFAULT_POSTHOG_KEY, host: DEFAULT_POSTHOG_HOST });
assert.deepEqual(posthogPublicConfig({ PUBLIC_POSTHOG_KEY: '', PUBLIC_POSTHOG_HOST: '' }), { token: DEFAULT_POSTHOG_KEY, host: DEFAULT_POSTHOG_HOST });
assert.deepEqual(
  posthogPublicConfig({ PUBLIC_POSTHOG_KEY: 'phc_overrideKey1', PUBLIC_POSTHOG_HOST: 'https://eu.i.posthog.com/' }),
  { token: 'phc_overrideKey1', host: 'https://eu.i.posthog.com' },
);
assert.equal(posthogPublicConfig({ PUBLIC_POSTHOG_HOST: 'http://evil.test' }).host, DEFAULT_POSTHOG_HOST);
assert.equal(posthogPublicConfig({ PUBLIC_POSTHOG_KEY: 'not-a-key' }).token, DEFAULT_POSTHOG_KEY);

const boot = posthogBootScript({ token: DEFAULT_POSTHOG_KEY, host: DEFAULT_POSTHOG_HOST, enabled: true });
assert.ok(boot.includes(`"token":"${DEFAULT_POSTHOG_KEY}"`));
assert.ok(boot.includes('"enabled":true'));
assert.equal(boot.includes('posthog.init('), false);

assert.equal(navVariant('?nav_preview=new'), 'new');
assert.equal(navVariant('nav_preview=current&due=2026-06'), 'current');
assert.equal(navVariant('?nav_preview=off'), null);
assert.equal(navVariant('?nav_preview=foo'), null);
assert.equal(navVariant(''), null);

assert.equal(readDoNotTrack(['1']), true);
assert.equal(readDoNotTrack(['yes', null]), true);
assert.equal(readDoNotTrack(['0', null, undefined]), false);
assert.equal(analyticsAllowed({ enabled: true, hostname: 'babysaleseason.com', doNotTrack: false }), true);
assert.equal(analyticsAllowed({ enabled: true, hostname: 'www.babysaleseason.com', doNotTrack: false }), true);
assert.equal(analyticsAllowed({ enabled: true, hostname: 'babysaleseason.pages.dev', doNotTrack: false }), false);
assert.equal(analyticsAllowed({ enabled: false, hostname: 'babysaleseason.com', doNotTrack: false }), false);
assert.equal(analyticsAllowed({ enabled: true, hostname: 'babysaleseason.com', doNotTrack: true }), false);

assert.equal(stripUrl('https://babysaleseason.com/strollers/nuna?nav_preview=new&due=2026-06#price'), 'https://babysaleseason.com/strollers/nuna');
assert.equal(stripUrl('https://www.google.com/search?q=secret#top'), 'https://www.google.com/search');
assert.equal(stripUrl('/sales-calendar?nav_preview=current#later'), '/sales-calendar');
assert.equal(pagePathOnly('/strollers/nuna.html?x=1'), '/strollers/nuna');
assert.equal(pagePathOnly('/'), '/');

const page = 'https://babysaleseason.com/newsletter?due=2026-06&email=parent@example.com&nav_preview=new#form';
const cleaned = beforeSend({
  event: '$pageview',
  properties: {
    $current_url: page,
    $referrer: 'https://www.google.com/search?q=snoo&utm_source=x#a',
    utm_source: 'newsletter',
    email: 'parent@example.com',
    note: 'reach me at parent@example.com',
    nav_variant: 'new',
    nav_preview: 'new',
    page_path: '/newsletter?due=2026-06',
    $set: { email: 'parent@example.com' },
  },
  $set: { email: 'parent@example.com' },
});
assert.ok(cleaned);
assert.equal(cleaned?.properties?.$current_url, 'https://babysaleseason.com/newsletter');
assert.equal(cleaned?.properties?.$referrer, 'https://www.google.com/search');
assert.equal(cleaned?.properties?.nav_variant, 'new');
assert.equal(cleaned?.properties?.page_path, '/newsletter');
assert.equal('email' in (cleaned?.properties || {}), false);
assert.equal('utm_source' in (cleaned?.properties || {}), false);
assert.equal('note' in (cleaned?.properties || {}), false);
assert.equal('$set' in (cleaned?.properties || {}), false);
assert.equal(cleaned?.$set, undefined);
assert.equal(beforeSend({ event: '$identify', properties: { email: 'a@b.co' } }), null);
assert.equal(beforeSend({ event: '$exception', properties: {} }), null);
assert.equal(beforeSend({ event: '$web_vitals', properties: {} }), null);
assert.equal(beforeSend({ event: '$snapshot', properties: {} }), null);
const badVariant = beforeSend({ event: 'retailer_clicked', properties: { nav_variant: 'off', page_path: '/x', retailer: 'amazon' } });
assert.equal(badVariant?.properties?.nav_variant, undefined);
assert.equal(badVariant?.properties?.retailer, 'amazon');

const go = '/go?to=' + encodeURIComponent('https://www.amazon.com/dp/B0TEST?tag=babysaleseaso-20') + '&s=albee&id=nuna-pipa&p=/car-seats/nuna-pipa';
const fromGo = retailerClickFromHref(go, '/car-seats/nuna-pipa', { sponsored: true });
assert.deepEqual(fromGo, { page_path: '/car-seats/nuna-pipa', retailer: 'albee', product_slug: 'nuna-pipa' });
assert.equal(JSON.stringify(fromGo).includes('amazon.com'), false);
assert.equal(JSON.stringify(fromGo).includes('tag='), false);

const amazon = retailerClickFromHref('https://www.amazon.com/s?k=Nuna+PIPA&tag=babysaleseaso-20', '/car-seats/nuna-pipa', {
  sponsored: true,
  retailer: 'amazon',
  product: 'nuna-pipa',
  page: '/car-seats/nuna-pipa',
});
assert.deepEqual(amazon, { page_path: '/car-seats/nuna-pipa', retailer: 'amazon', product_slug: 'nuna-pipa' });
assert.equal(retailerClickFromHref('https://www.amazon.com/gp/help/customer/display.html?nodeId=1', '/about', { sponsored: false }), null);
assert.equal(retailerClickFromHref('/strollers?nav_preview=new', '/strollers', { sponsored: false }), null);
assert.equal(retailerClickFromHref('mailto:hello@babysaleseason.com', '/', { sponsored: false }), null);

const state = { el: null as object | null, at: 0 };
const cta = {};
const row = {};
assert.equal(shouldCountClick(state, cta, 1_000), true);
assert.equal(shouldCountClick(state, cta, 1_200), false);
assert.equal(shouldCountClick(state, row, 1_200), true);
assert.equal(shouldCountClick(state, cta, 1_800), true);

console.log('analytics: all tests passed');
