// Newsletter signup logic, shared by the Cloudflare Worker (worker/index.ts).
// No Node or Cloudflare APIs here, so it can be unit-tested with plain `tsx`.
//
// Provider: Mailchimp Marketing API (https://mailchimp.com/developer/marketing/api/list-members/).
// - MAILCHIMP_API_KEY + MAILCHIMP_LIST_ID set -> upsert the member with status_if_new "pending"
//   (Mailchimp emails a double opt-in confirmation), then tag them (default tag "website").
// - Either var missing -> nothing is stored; the visitor gets a friendly "signups open soon" message.
import { md5 } from './md5';

export type SubscribeResult =
  | { ok: true; status: 'pending' | 'already' }
  | { ok: false; code: 'invalid' | 'unavailable' | 'blocked' | 'error'; error: string };

export interface MailchimpConfig { apiKey?: string; listId?: string; tag?: string }

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const MESSAGES = {
  pending: 'Almost done! Check your inbox (and promotions or spam) for a confirm email from us, then tap the link.',
  already: "You're already on the list. Thanks!",
  invalid: 'Please enter a valid email address.',
  unavailable: "Signups open very soon. We're still setting up the newsletter. Please check back in a few days!",
  blocked: "We can't add this address automatically (it was unsubscribed or removed before). Reply to any of our emails or contact us and we'll sort it out.",
  error: 'Something went wrong on our side. Please try again in a minute.',
} as const;

/** "abc123-us20" -> "us20". Returns null for keys without a datacenter suffix. */
export function mailchimpDatacenter(apiKey: string): string | null {
  const m = /-([a-z]+\d+)$/.exec(apiKey.trim());
  return m ? m[1] : null;
}

// ---------- Optional due date / birthday ----------
export type BabyInput = { stage?: string; month?: string | number; year?: string | number; date?: string };
export type BabyFields = { DUEDATE: string; BABYSTAGE: 'expecting' | 'born' };

const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (isoDate: string, n: number) => iso(new Date(Date.parse(isoDate + 'T00:00:00Z') + n * 86400000));

/**
 * Turns the optional form fields into Mailchimp merge fields, or null if nothing usable was given.
 * Never throws and never blocks a signup: anything odd is simply ignored.
 * - exact date wins; otherwise month + year is saved as the 1st of that month
 * - expecting: up to ~10 months ahead (and a month late); born: up to 3 years back
 */
export function normalizeBaby(input: BabyInput | undefined, today = iso(new Date())): BabyFields | null {
  if (!input) return null;
  let date: string | null = null;
  const d = String(input.date ?? '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d + 'T00:00:00Z')) && iso(new Date(d + 'T00:00:00Z')) === d) date = d;
  if (!date) {
    const m = Number(input.month), y = Number(input.year);
    if (Number.isInteger(m) && m >= 1 && m <= 12 && Number.isInteger(y) && y >= 2000 && y <= 2100) date = `${y}-${String(m).padStart(2, '0')}-01`;
  }
  if (!date) return null;
  const st = String(input.stage ?? '').toLowerCase();
  const stage: 'expecting' | 'born' = st === 'born' || st === 'expecting' ? st : date > today ? 'expecting' : 'born';
  const ok = stage === 'expecting' ? date >= addDays(today, -45) && date <= addDays(today, 310) : date <= today && date >= addDays(today, -3 * 366);
  return ok ? { DUEDATE: date, BABYSTAGE: stage } : null;
}

export const subscriberHash = (email: string) => md5(email.trim().toLowerCase());

export async function subscribe(
  rawEmail: string,
  opts: MailchimpConfig & { source?: string; ip?: string; baby?: BabyInput; today?: string; fetchImpl?: typeof fetch },
): Promise<SubscribeResult> {
  const email = rawEmail.trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) return { ok: false, code: 'invalid', error: MESSAGES.invalid };
  const dc = opts.apiKey ? mailchimpDatacenter(opts.apiKey) : null;
  if (!opts.apiKey || !opts.listId || !dc) return { ok: false, code: 'unavailable', error: MESSAGES.unavailable };

  const doFetch = opts.fetchImpl ?? fetch;
  const member = `https://${dc}.api.mailchimp.com/3.0/lists/${encodeURIComponent(opts.listId)}/members/${subscriberHash(email)}`;
  const headers = { Authorization: `Basic ${btoa(`bss:${opts.apiKey.trim()}`)}`, 'Content-Type': 'application/json' };
  const call = (url: string, method: string, body: unknown) => doFetch(url, { method, headers, body: JSON.stringify(body) });

  try {
    const body: Record<string, unknown> = { email_address: email, status_if_new: 'pending' };
    if (opts.ip) body.ip_signup = opts.ip;
    const baby = normalizeBaby(opts.baby, opts.today);
    if (baby) body.merge_fields = baby; // only sent when given, so existing data is never blanked
    let r = await call(member, 'PUT', body);
    let j = (await r.json().catch(() => ({}))) as { status?: string | number; title?: string; detail?: string };
    // If Mailchimp rejects the optional fields for any reason, still sign the person up without them.
    if (!r.ok && baby && /merge field/i.test(`${j.title ?? ''} ${j.detail ?? ''}`)) {
      console.error('mailchimp rejected merge fields, retrying without them', j.detail);
      delete body.merge_fields;
      r = await call(member, 'PUT', body);
      j = (await r.json().catch(() => ({}))) as typeof j;
    }

    if (!r.ok) {
      const text = `${j.title ?? ''} ${j.detail ?? ''}`;
      console.error('mailchimp error', r.status, text.slice(0, 300));
      if (r.status === 400 && /invalid|fake|valid email|domain/i.test(text) && !/compliance|forgotten/i.test(text)) return { ok: false, code: 'invalid', error: MESSAGES.invalid };
      if (r.status === 400 && /compliance|forgotten|permanently deleted/i.test(text)) return { ok: false, code: 'blocked', error: MESSAGES.blocked };
      return { ok: false, code: 'error', error: MESSAGES.error };
    }

    // Someone who unsubscribed earlier and is signing up again: ask Mailchimp to send a fresh confirmation.
    if (j.status === 'unsubscribed') {
      r = await call(member, 'PATCH', { status: 'pending' });
      j = (await r.json().catch(() => ({}))) as typeof j;
      if (!r.ok) return { ok: false, code: 'blocked', error: MESSAGES.blocked };
    }
    if (j.status === 'cleaned') return { ok: false, code: 'invalid', error: MESSAGES.invalid };

    // Tag (best effort; a failure here doesn't fail the signup).
    const tags = [opts.tag || 'website', opts.source ? `src-${opts.source}`.slice(0, 50) : null].filter(Boolean).map((name) => ({ name, status: 'active' }));
    await call(`${member}/tags`, 'POST', { tags }).catch((e) => console.error('mailchimp tag failed', e));

    return { ok: true, status: j.status === 'subscribed' ? 'already' : 'pending' };
  } catch (e) {
    console.error('mailchimp fetch failed', e);
    return { ok: false, code: 'error', error: MESSAGES.error };
  }
}
