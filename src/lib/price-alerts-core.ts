// Price-drop email alerts: pure logic shared by the Worker (worker/price-alerts.ts) and the tests.
// No Node or Cloudflare APIs here, so it runs under plain `tsx`. See docs/price-alerts.md.
//
// Rules (also on the product page and in the privacy policy):
//   - Target set:    email when the best tracked price is at or below the target.
//   - No target:     email after a meaningful drop, NO_TARGET_DROP (5%) or more below the price when they signed up.
//   - No repeats:    after an email, the same alert only emails again if the price falls another REPEAT_DROP (5%)
//                    below the last price we emailed about, or if the price went back above the line and then
//                    dropped again at least COOLDOWN_DAYS after the last email.
//   - Double opt-in: alert emails only go to confirmed alerts (the confirm email is sent once sending is live).
import { EMAIL_RE } from './subscribe-core';

export const DEFAULT_TARGET_PCT = 0.1; // the form prefills about 10% under today's best price
export const NO_TARGET_DROP = 0.05;
export const REPEAT_DROP = 0.05;
export const COOLDOWN_DAYS = 7;
export const MAX_ALERTS_PER_EMAIL = 30;
export const UNCONFIRMED_TTL_DAYS = 14; // unconfirmed alerts are deleted this long after the confirm email went out

/** One product's current best price, built at deploy time from data/ (src/pages/api/alert-prices.json.ts). */
export type AlertPrice = {
  slug: string; name: string; path: string;
  price: number | null;   // lowest fresh in-stock price (null: no verified current price)
  store: string | null;   // store with that price
  date: string | null;    // day it was checked
  lowest: number | null;  // lowest in-stock price we've tracked
  buy: string | null;     // absolute https://babysaleseason.com/go?... link to that store (never Amazon), or null
};
export type AlertPrices = { version: string; products: Record<string, AlertPrice> };

/** What's stored per alert (D1 table price_alerts, migrations/0003_price_alerts.sql). */
export type AlertRow = {
  id: number; email: string; product: string;
  target_price: number | null; price_at_signup: number | null;
  created_at: string; confirmed: number; confirmed_at: string | null; confirm_sent_at: string | null;
  token: string; last_notified_price: number | null; last_notified_at: string | null;
};

export const round2 = (n: number) => Math.round(n * 100) / 100;
export const suggestedTarget = (price: number | null) => (price && price > 0 ? Math.max(1, Math.floor(price * (1 - DEFAULT_TARGET_PCT))) : null);

export function fmtMoney(n: number | null | undefined) {
  if (n == null) return '';
  const cents = !Number.isInteger(n);
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
}

export const MESSAGES = {
  invalid_email: 'Please enter a valid email address.',
  invalid_product: "We couldn't find that product. Please reload the page and try again.",
  invalid_target: 'Please enter a target price in dollars, or leave it blank.',
  target_too_high: "That's at or above today's best price. Pick a lower target, or leave it blank to hear about any real drop.",
  target_too_low: "That target is too far below today's price for us to ever see it. Try something closer.",
  target_required: "We don't have a verified current price for this one, so please set a target price.",
  too_many: "You've set the maximum number of alerts for this email. Stop one from an alert email first.",
  rate_limited: 'Too many tries. Please wait a few minutes and try again.',
  unavailable: "Price alerts aren't available right now. Please try again later.",
  error: 'Something went wrong on our side. Please try again in a minute.',
} as const;
export type AlertErrorCode = keyof typeof MESSAGES;

/** "" / undefined -> null (no target); "$1,234.50" -> 1234.5; anything else -> 'invalid'. */
export function parseTarget(raw: unknown): number | null | 'invalid' {
  if (raw == null) return null;
  const s = String(raw).trim().replace(/^\$/, '').replace(/,/g, '');
  if (!s) return null;
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(s)) return 'invalid';
  const n = Number(s);
  return n > 0 ? round2(n) : 'invalid';
}

export function normalizeEmail(raw: unknown): string | null {
  const e = String(raw ?? '').trim().toLowerCase();
  return e.length <= 254 && EMAIL_RE.test(e) ? e : null;
}

export type SignupCheck =
  | { ok: true; email: string; product: AlertPrice; target: number | null }
  | { ok: false; code: AlertErrorCode };

export function validateSignup(input: { email?: unknown; product?: unknown; target?: unknown }, prices: AlertPrices): SignupCheck {
  const email = normalizeEmail(input.email);
  if (!email) return { ok: false, code: 'invalid_email' };
  const slug = String(input.product ?? '');
  const product = /^[a-z0-9-]{1,80}$/.test(slug) ? prices.products[slug] : undefined;
  if (!product) return { ok: false, code: 'invalid_product' };
  const target = parseTarget(input.target);
  if (target === 'invalid') return { ok: false, code: 'invalid_target' };
  if (product.price == null) {
    if (target == null) return { ok: false, code: 'target_required' };
  } else if (target != null) {
    if (target >= product.price) return { ok: false, code: 'target_too_high' };
    if (target < product.price * 0.2) return { ok: false, code: 'target_too_low' };
  }
  return { ok: true, email, product, target };
}

export const successMessage = (name: string, target: number | null, current: number | null) =>
  target != null
    ? `You're set. We'll email you if the ${name} drops below ${fmtMoney(target)}.`
    : `You're set. We'll email you if the ${name} drops 5% or more from ${fmtMoney(current)}.`;

/** The price at or below which this alert fires, or null if it can't fire yet. */
export function alertLine(a: Pick<AlertRow, 'target_price' | 'price_at_signup'>): number | null {
  if (a.target_price != null) return a.target_price;
  return a.price_at_signup != null ? round2(a.price_at_signup * (1 - NO_TARGET_DROP)) : null;
}

export type Decision = 'notify' | 'reset' | 'none';
/**
 * notify: send a drop email now (and record last_notified_price = price).
 * reset:  price went back above the line, so forget the last emailed price (a later fresh drop can email again,
 *         subject to COOLDOWN_DAYS).
 */
export function dropDecision(a: Pick<AlertRow, 'target_price' | 'price_at_signup' | 'last_notified_price' | 'last_notified_at'>, price: number | null, now = Date.now()): Decision {
  const line = alertLine(a);
  if (line == null || price == null) return 'none';
  if (price <= line + 0.005) {
    if (a.last_notified_price != null) return price <= a.last_notified_price * (1 - REPEAT_DROP) + 0.005 ? 'notify' : 'none';
    if (a.last_notified_at && now - Date.parse(a.last_notified_at) < COOLDOWN_DAYS * 864e5) return 'none';
    return 'notify';
  }
  return a.last_notified_price != null ? 'reset' : 'none';
}

/** Random URL-safe token for confirm / stop / unsubscribe links (24 bytes -> 32 chars). */
export function newToken(): string {
  const b = new Uint8Array(24);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export const TOKEN_RE = /^[A-Za-z0-9_-]{20,64}$/;

// ---------- email content ----------
export type EmailContent = { subject: string; html: string; text: string; headers: Record<string, string> };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const C = { bg: '#fbf7f1', card: '#fffdf9', line: '#ebe3d8', ink: '#2d2a32', muted: '#6b6470', clay: '#c2754f', sage: '#4f7a5f' };
const FONT = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";

/** Postal address for the email footer (CAN-SPAM). TODO(owner): fill in before turning sending on (docs/price-alerts.md). */
export const ADDRESS = '';
const sender = `BabySaleSeason${ADDRESS ? ` · ${ADDRESS}` : ''}`;

export const alertLinks = (origin: string, token: string) => ({
  confirm: `${origin}/api/alerts/confirm?t=${token}`,
  stop: `${origin}/api/alerts/stop?t=${token}`,
  unsubscribe: `${origin}/api/alerts/unsubscribe?t=${token}`,
});
const utm = (origin: string, path: string, content: string) => `${origin}${path}?utm_source=price-alert&utm_medium=email&utm_campaign=price-alert&utm_content=${content}`;

function shell(preheader: string, body: string, links: { stop: string; unsubscribe: string }, why: string) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:${C.bg};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${C.bg}"><tr><td align="center" style="padding:20px 10px;">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;">
<tr><td style="padding:0 8px 12px;${FONT}font-size:14px;font-weight:bold;color:${C.clay};">BabySaleSeason</td></tr>
<tr><td bgcolor="${C.card}" style="background:${C.card};border:1px solid ${C.line};border-radius:12px;padding:24px;${FONT}color:${C.ink};font-size:15px;line-height:1.55;">
${body}
</td></tr>
<tr><td style="padding:14px 8px;${FONT}font-size:12px;line-height:1.5;color:${C.muted};">${esc(why)} <a href="${links.stop}" style="color:${C.muted};">Stop this alert</a> · <a href="${links.unsubscribe}" style="color:${C.muted};">Unsubscribe from all price alerts</a><br>${esc(sender)}</td></tr>
</table></td></tr></table></body></html>`;
}
const button = (href: string, label: string) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0 6px;"><tr><td bgcolor="${C.clay}" style="background:${C.clay};border-radius:999px;"><a href="${href}" style="display:inline-block;padding:12px 22px;${FONT}font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:999px;">${esc(label)}</a></td></tr></table>`;
const unsubHeaders = (unsubscribe: string) => ({ 'List-Unsubscribe': `<${unsubscribe}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' });

/** Double opt-in email, sent once per alert (re-sent at most once a day if they sign up again). */
export function confirmEmail(a: Pick<AlertRow, 'token' | 'target_price' | 'price_at_signup'>, p: AlertPrice, origin: string): EmailContent {
  const L = alertLinks(origin, a.token);
  const what = a.target_price != null ? `drops to ${fmtMoney(a.target_price)} or less` : `drops 5% or more from ${fmtMoney(a.price_at_signup)}`;
  const subject = `Confirm your price alert: ${p.name}`;
  const html = shell(`One tap and we'll email you when it ${what}.`,
    `<h1 style="margin:0 0 10px;font-size:20px;line-height:1.3;">Confirm your price alert</h1>
<p style="margin:0 0 10px;">You asked us to email you when the <strong>${esc(p.name)}</strong> ${esc(what)}. Tap below to turn it on.</p>
${button(L.confirm, 'Confirm my alert')}
<p style="margin:12px 0 0;font-size:13px;color:${C.muted};">Didn't ask for this? Ignore this email and nothing happens; we delete unconfirmed alerts after ${UNCONFIRMED_TTL_DAYS} days.</p>`,
    L, 'You got this because someone entered this address for a price alert on babysaleseason.com.');
  const text = `Confirm your price alert\n\nYou asked us to email you when the ${p.name} ${what}. Confirm here:\n${L.confirm}\n\nDidn't ask for this? Ignore this email; unconfirmed alerts are deleted after ${UNCONFIRMED_TTL_DAYS} days.\n\nStop this alert: ${L.stop}\nUnsubscribe from all price alerts: ${L.unsubscribe}\n\n${sender}\n`;
  return { subject, html, text, headers: unsubHeaders(L.unsubscribe) };
}

/** The price-drop email. oldPrice: the last price we emailed about, else the price when they signed up. */
export function dropEmail(a: Pick<AlertRow, 'token' | 'target_price' | 'price_at_signup' | 'last_notified_price'>, p: AlertPrice, origin: string): EmailContent {
  if (p.price == null) throw new Error('dropEmail needs a current price');
  const L = alertLinks(origin, a.token);
  const oldPrice = a.last_notified_price ?? a.price_at_signup;
  const isLowest = p.lowest != null && p.price <= p.lowest + 0.005;
  const page = utm(origin, p.path, `drop-${p.slug}`);
  const buy = p.buy ?? page;
  const store = p.store ?? 'the store';
  const subject = `Price drop: ${p.name} is now ${fmtMoney(p.price)}${p.store ? ` at ${p.store}` : ''}`;
  const priceLine = oldPrice != null && oldPrice > p.price
    ? `<span style="text-decoration:line-through;color:${C.muted};">${fmtMoney(oldPrice)}</span> &rarr; <strong style="color:${C.sage};font-size:22px;">${fmtMoney(p.price)}</strong>`
    : `<strong style="color:${C.sage};font-size:22px;">${fmtMoney(p.price)}</strong>`;
  const html = shell(`${fmtMoney(p.price)} at ${store}${isLowest ? ', the lowest we\'ve tracked' : ''}.`,
    `<p style="margin:0 0 4px;font-size:13px;color:${C.muted};">Price alert${a.target_price != null ? ` · your target: ${fmtMoney(a.target_price)}` : ''}</p>
<h1 style="margin:0 0 10px;font-size:20px;line-height:1.3;"><a href="${page}" style="color:${C.ink};text-decoration:none;">${esc(p.name)}</a></h1>
<p style="margin:0 0 6px;">${priceLine} at ${esc(store)}</p>
${isLowest ? `<p style="margin:0 0 6px;color:${C.sage};font-weight:bold;">This is the lowest price we've tracked for it.</p>` : ''}
${button(buy, p.buy ? `See it at ${store} →` : 'See today\'s prices →')}
<p style="margin:12px 0 0;font-size:13px;color:${C.muted};">Prices change fast, so check the store before you buy. <a href="${page}" style="color:${C.muted};">Price history and every store's price</a>. Some store links are affiliate links; we may earn a commission at no cost to you.</p>`,
    L, "You're getting this because you set a price alert on babysaleseason.com.");
  const text = `Price drop: ${p.name}\n\n${oldPrice != null && oldPrice > p.price ? `Was ${fmtMoney(oldPrice)}, now ` : 'Now '}${fmtMoney(p.price)} at ${store}.${a.target_price != null ? ` Your target: ${fmtMoney(a.target_price)}.` : ''}\n${isLowest ? "This is the lowest price we've tracked for it.\n" : ''}\nSee it: ${buy}\nPrice history: ${page}\n\nPrices change fast, so check the store before you buy. Some store links are affiliate links.\n\nStop this alert: ${L.stop}\nUnsubscribe from all price alerts: ${L.unsubscribe}\n\n${sender}\n`;
  return { subject, html, text, headers: unsubHeaders(L.unsubscribe) };
}
