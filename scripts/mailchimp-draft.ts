// Pushes a generated newsletter issue into its Mailchimp DRAFT campaign (creates the draft the first time).
// Usage: npm run newsletter:push -- --issue=2 [--test=you@example.com]
//   Reads content/newsletter/issue-00N.md (subject, preview, send_date, edition front matter) and issue-00N.html,
//   which `npm run newsletter -- --issue=N --send-date=...` writes. Campaign IDs live in content/newsletter/campaigns.json,
//   so re-running updates the same draft.
// It never sends or schedules to the list: there is no code path here for /actions/send or /actions/schedule, and it
// refuses to touch a campaign that isn't a draft (status "save"). --test sends ONE test email to the given address(es).
// API key: MAILCHIMP_API_KEY from the environment or .mailchimp.env (gitignored). It's never printed.
import fs from 'node:fs';

const arg = (k: string) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const issue = Number(arg('issue'));
if (!issue) throw new Error('--issue=N is required');
const testTo = arg('test')?.split(',').map((s) => s.trim()).filter(Boolean) ?? [];
const testSubject = arg('test-subject');

const LIST_ID = '1d93ecc0ac';
const FROM_NAME = 'Jonathan at BabySaleSeason';
const REPLY_TO = 'hello@babysaleseason.com';
const MAP_FILE = 'content/newsletter/campaigns.json';

const key = process.env.MAILCHIMP_API_KEY || (fs.existsSync('.mailchimp.env')
  ? fs.readFileSync('.mailchimp.env', 'utf8').match(/^MAILCHIMP_API_KEY=(.+)$/m)?.[1]?.trim().replace(/^["']|["']$/g, '')
  : undefined);
if (!key) throw new Error('MAILCHIMP_API_KEY not set (env or .mailchimp.env)');
const dc = key.split('-').pop();
const API = `https://${dc}.api.mailchimp.com/3.0`;
async function mc(method: string, path: string, body?: unknown) {
  if (/\/actions\/(send|schedule)\b/.test(path)) throw new Error('refusing to send or schedule a campaign to the list');
  const r = await fetch(API + path, {
    method,
    headers: { Authorization: 'Basic ' + Buffer.from('x:' + key).toString('base64'), 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`Mailchimp ${method} ${path} -> ${r.status}: ${text.replace(key as string, '***').slice(0, 500)}`);
  return text ? JSON.parse(text) : null;
}

const base = `content/newsletter/issue-${String(issue).padStart(3, '0')}`;
const md = fs.readFileSync(base + '.md', 'utf8');
const html = fs.readFileSync(base + '.html', 'utf8');
const fm = (k: string) => {
  const v = md.match(new RegExp(`^${k}: (.*)$`, 'm'))?.[1];
  return v?.startsWith('"') ? JSON.parse(v) : v;
};
const subject = fm('subject');
const preview = fm('preview');
const sendDate = fm('send_date');
const edition = fm('edition');
if (!subject || !preview || !sendDate) throw new Error(`${base}.md is missing subject/preview/send_date`);
if (preview.length > 150) throw new Error(`preview text is ${preview.length} chars; Mailchimp cuts it at 150`);
// Not an Amazon Associates site: plain Amazon links are fine, tagged/short ones are not.
if (/babysaleseaso-20|href="[^"]*amzn\.|href="[^"]*amazon\.[^"]*[?&](tag|ascsubtag|linkCode)=/i.test(html) || /\bto=https?%3A%2F%2F(www\.)?amazon\.[^"&]*(%3F|%26)(tag|ascsubtag)%3D/i.test(html)) throw new Error('Tagged Amazon link found in the email HTML');

const LABEL: Record<string, string> = { 'black-friday': 'Black Friday', 'cyber-monday': 'Cyber Monday', 'post-cyber-monday': 'After Cyber Monday' };
const sendLong = new Date(sendDate + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).replace(/,(?= \w{3} )/, '');
const title = arg('title') || `Issue #${issue}${edition && LABEL[edition] ? ' ' + LABEL[edition] : ''} (send ${sendLong}) DRAFT`;

const map: Record<string, string> = fs.existsSync(MAP_FILE) ? JSON.parse(fs.readFileSync(MAP_FILE, 'utf8')) : {};
const settings = { subject_line: subject, preview_text: preview, title, from_name: FROM_NAME, reply_to: REPLY_TO, auto_footer: false, inline_css: false };

let id = map[String(issue)];
if (id) {
  const c = await mc('GET', `/campaigns/${id}?fields=id,status,recipients.list_id`);
  if (c.status !== 'save') throw new Error(`campaign ${id} is "${c.status}", not a draft; not touching it`);
  await mc('PATCH', `/campaigns/${id}`, { settings });
  console.log('updated draft', id);
} else {
  const c = await mc('POST', '/campaigns', {
    type: 'regular',
    recipients: { list_id: LIST_ID },
    settings,
    tracking: { opens: true, html_clicks: true, text_clicks: false },
  });
  id = c.id as string;
  map[String(issue)] = id;
  fs.writeFileSync(MAP_FILE, JSON.stringify(map, null, 2) + '\n');
  console.log('created draft', id);
}
await mc('PUT', `/campaigns/${id}/content`, { html });

const c = await mc('GET', `/campaigns/${id}?fields=id,status,settings.title,settings.subject_line,settings.preview_text,recipients.list_id,recipients.recipient_count`);
console.log(JSON.stringify(c, null, 1));
const chk = await mc('GET', `/campaigns/${id}/send-checklist`);
console.log('checklist ready:', chk.is_ready, (chk.items || []).filter((i: any) => i.type !== 'success').map((i: any) => `${i.type}: ${i.heading} ${i.details}`).join(' | '));

if (testTo.length) {
  // Mailchimp tests use the campaign subject. Optionally send under a temporary
  // subject (e.g. "… [test 4]") so Gmail doesn't thread/trim against earlier tests,
  // then restore the real subject so the draft is unchanged for the list send.
  if (testSubject) {
    await mc('PATCH', `/campaigns/${id}`, { settings: { ...settings, subject_line: testSubject } });
  }
  await mc('POST', `/campaigns/${id}/actions/test`, { test_emails: testTo, send_type: 'html' });
  console.log('test sent to', testTo.join(', '), testSubject ? `subject: ${testSubject}` : '');
  if (testSubject) {
    await mc('PATCH', `/campaigns/${id}`, { settings });
    console.log('restored campaign subject:', subject);
  }
}
