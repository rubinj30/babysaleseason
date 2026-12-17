// Re-sends Mailchimp's double opt-in confirmation email, ONCE per person ever, to members of the
// audience who have been stuck in "pending" for more than 36 hours.
//
//   node scripts/resend-pending-confirms.mjs            # do it
//   node scripts/resend-pending-confirms.mjs --dry-run  # only report who would get one
//   options: --hours=36  --list=1d93ecc0ac
//
// API key: MAILCHIMP_API_KEY from the environment or .mailchimp.env (gitignored). Never printed.
// Output: counts, subscriber hashes (MD5 of the lowercased email) and pending ages only, never emails.
// Log: data/confirm-resends.json = [{ email_hash, resent_at }]. Anyone in it is skipped forever.
//
// Failures: if Mailchimp rejects the "transactional"/"unsubscribed" PATCH or the "pending" PATCH, that person is
// counted as failed (reason printed, exit non-zero), even if they are still "pending" afterward. They stay in the
// log (written before the attempt), so they never get a second automatic try.
//
// Likely bots: a pending member whose signup IP is in a known hosting/datacenter range AND whose BABYSTAGE and
// DUEDATE are both blank is printed as "skipped (likely bot)" and never resent or logged. Nothing is archived,
// deleted or unsubscribed. Extra ranges: --bot-prefixes=a,b or BOT_IP_PREFIXES=a,b (comma-separated IP prefixes).
//
// Method (Mailchimp Marketing API has no "resend confirmation" endpoint):
//   PATCH status "pending" on a member who is ALREADY pending is not guaranteed to send anything (widely reported
//   as a no-op); Mailchimp reliably sends the opt-in email on a transition INTO "pending". Their own docs (E-Commerce guide) describe the
//   supported way to trigger double opt-in for an existing contact: set status "transactional", then PATCH
//   status "pending". We use that rather than unsubscribe/archive: "transactional" is not an opt-out, adds no
//   unsubscribe record (which could later block re-subscribing, "compliance state") and deletes nothing.
//   Merge fields, tags and signup timestamps are kept. If Mailchimp rejects "transactional", we fall back to
//   "unsubscribed" -> "pending". After each person we re-read the member and, if they are not "pending", retry
//   PATCH "pending" until they are (and exit non-zero if that still fails, so a cron job surfaces it).
// Note: Mailchimp throttles confirmation emails (reportedly one per address per ~48h), which is fine here
// because people are only eligible after 36h pending and the original email went out at signup.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const DRY = args.includes('--dry-run');
const arg = (name, def) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? def;
const HOURS = Number(arg('hours', 36));
const LIST = arg('list', process.env.MAILCHIMP_LIST_ID || '1d93ecc0ac');
const LOG = path.join(ROOT, 'data', 'confirm-resends.json');

const envFile = path.join(ROOT, '.mailchimp.env');
const key = (process.env.MAILCHIMP_API_KEY || (fs.existsSync(envFile)
  ? fs.readFileSync(envFile, 'utf8').match(/^MAILCHIMP_API_KEY=(.+)$/m)?.[1] : '') || '').trim().replace(/^["']|["']$/g, '');
const dc = /-([a-z]+\d+)$/.exec(key)?.[1];
if (!key || !dc) { console.error('MAILCHIMP_API_KEY missing or has no datacenter suffix (env or .mailchimp.env)'); process.exit(2); }
const API = `https://${dc}.api.mailchimp.com/3.0`;
const headers = { Authorization: `Basic ${Buffer.from(`bss:${key}`).toString('base64')}`, 'Content-Type': 'application/json' };

async function mc(method, p, body) {
  const r = await fetch(API + p, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(`${method} ${p.replace(/members\/[0-9a-f]{32}/, 'members/<hash>')} -> ${r.status} ${j.title ?? ''}: ${String(j.detail ?? '').replace(/\S+@\S+/g, '<email>').slice(0, 200)}`); e.status = r.status; throw e; }
  return j;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// --- log (hashes only) ---
const log = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : [];
const done = new Set(log.map((e) => e.email_hash));
const saveLog = () => { fs.mkdirSync(path.dirname(LOG), { recursive: true }); fs.writeFileSync(LOG, JSON.stringify(log, null, 2) + '\n'); };

// --- pending members ---
const members = [];
for (let offset = 0; ; offset += 500) {
  const j = await mc('GET', `/lists/${LIST}/members?status=pending&count=500&offset=${offset}&fields=total_items,members.id,members.status,members.timestamp_signup,members.timestamp_opt,members.last_changed,members.ip_signup,members.ip_opt,members.merge_fields`);
  members.push(...j.members);
  if (members.length >= j.total_items || j.members.length === 0) break;
}
const now = Date.now();
// Pending since: signup time (set by our signup form via ip_signup), else opt time, else last status change.
const since = (m) => Date.parse(m.timestamp_signup || m.timestamp_opt || m.last_changed);
const ageH = (m) => (now - since(m)) / 3600000;
const fmt = (h) => `${h.toFixed(1)}h (${(h / 24).toFixed(1)}d)`;

// --- likely-bot check: datacenter signup IP + blank baby fields ---
// Prefixes are matched case-insensitively against the start of the IP (Mailchimp may shorten IPv6).
const DATACENTER_PREFIXES = [
  // seen in the Dec 15-17 bot signups
  '2001:19f0:', // Linode / Akamai
  '2a03:f80:', '2a05:f480:', // EDIS
  '2401:c080:', // Vultr
  // DigitalOcean
  '2604:a880:', '2400:6180:',
  // OVH
  '2001:41d0:', '2402:1f00:', '2607:5300:',
  // Hetzner
  '2a01:4f8:', '2a01:4f9:',
  // AWS
  '2600:1f', '2406:da', '2a05:d0',
  // Google Cloud
  '2600:1900:', '2600:1901:',
];
const extra = `${arg('bot-prefixes', '')},${process.env.BOT_IP_PREFIXES || ''}`
  .split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
const prefixes = [...new Set([...DATACENTER_PREFIXES.map((x) => x.toLowerCase()), ...extra])];
const blank = (v) => v == null || String(v).trim() === '';
const likelyBot = (m) => {
  const ip = String(m.ip_signup || m.ip_opt || '').trim().toLowerCase();
  if (!ip || !prefixes.some((p) => ip.startsWith(p))) return false;
  const mf = m.merge_fields || {};
  return blank(mf.BABYSTAGE) && blank(mf.DUEDATE);
};

const over = members.filter((m) => ageH(m) > HOURS);
const already = over.filter((m) => done.has(m.id));
const bots = over.filter((m) => !done.has(m.id) && likelyBot(m));
const todo = over.filter((m) => !done.has(m.id) && !likelyBot(m));
const label = (m) => done.has(m.id) ? 'already resent' : ageH(m) <= HOURS ? 'too new' : likelyBot(m) ? 'skipped (likely bot)' : DRY ? 'would resend' : 'resend';
console.log(`${DRY ? '[dry-run] ' : ''}list ${LIST}: ${members.length} pending, ${over.length} pending > ${HOURS}h, ${already.length} already resent before, ${bots.length} skipped (likely bot), ${todo.length} to resend now`);
for (const m of members) console.log(`  ${m.id}  pending ${fmt(ageH(m))}  ${label(m)}`);
if (DRY || todo.length === 0) process.exit(0);

let sent = 0, failed = 0;
for (const m of todo) {
  const p = `/lists/${LIST}/members/${m.id}`;
  // Record first, so a crash mid-way can never lead to a second resend for this person.
  log.push({ email_hash: m.id, resent_at: new Date().toISOString() });
  saveLog();
  let via = 'transactional';
  let rejected = ''; // set when Mailchimp rejects a status change; such a person is failed, never resent
  try {
    try { await mc('PATCH', p, { status: 'transactional' }); }
    catch (e) {
      console.error(`  ${m.id}: transactional rejected (${e.message}), falling back to unsubscribed`); via = 'unsubscribed';
      try { await mc('PATCH', p, { status: 'unsubscribed' }); }
      catch (e2) { rejected = `transactional and unsubscribed rejected (${e2.message})`; throw e2; }
    }
    await sleep(1500);
    try { await mc('PATCH', p, { status: 'pending' }); }
    catch (e) { rejected = `pending rejected (${e.message})`; throw e; }
  } catch (e) { console.error(`  ${m.id}: ${e.message}`); }
  // Verify and repair: the member must end up "pending".
  let status = '';
  for (let i = 0; i < 4; i++) {
    await sleep(1000 * (i + 1));
    status = (await mc('GET', `${p}?fields=status`).catch(() => ({}))).status;
    if (status === 'pending') break;
    await mc('PATCH', p, { status: 'pending' }).catch((e) => console.error(`  ${m.id}: repair attempt ${i + 1}: ${e.message}`));
  }
  if (rejected) { failed++; console.error(`  ${m.id}: FAILED, not resent: ${rejected}${status && status !== 'pending' ? ` (status now ${status})` : ''}`); }
  else if (status === 'pending') { sent++; console.log(`  ${m.id}: resent via ${via} -> pending (was pending ${fmt(ageH(m))})`); }
  else { failed++; console.error(`  ${m.id}: NOT pending after resend (status ${status || 'unknown'}), needs a manual look in Mailchimp`); }
}
console.log(`resent ${sent}, failed ${failed}; log: data/confirm-resends.json (${log.length} total)`);
process.exit(failed ? 1 : 0);
