// Outgoing email for price alerts, behind one small interface so the provider is a config choice, not a code change.
// NOTHING IS SENT until EMAIL_PROVIDER is set on the Pages project. Until then getEmailSender() returns null:
// signups are stored, no confirm or alert emails go out. See docs/price-alerts.md for the provider comparison.
//
// To go live (after the sending domain is verified with the provider):
//   EMAIL_PROVIDER = resend | postmark | brevo | cloudflare     (plain variable)
//   EMAIL_FROM     = "BabySaleSeason <alerts@babysaleseason.com>" (plain variable, optional; this is the default)
//   EMAIL_API_KEY  = provider API key                             (SECRET, not needed for "cloudflare")
//   cloudflare: instead of a key, add a send_email binding named EMAIL (Email Service, Workers Paid plan).
// Adding another provider = one more entry in ADAPTERS.

export type OutgoingEmail = { to: string; subject: string; html: string; text: string; headers?: Record<string, string> };
export interface EmailSender { name: string; send(m: OutgoingEmail): Promise<{ id?: string }> } // throws on failure

type SendEmailBinding = { send(message: Record<string, unknown>): Promise<{ messageId?: string }> };
export interface EmailEnv { EMAIL_PROVIDER?: string; EMAIL_FROM?: string; EMAIL_API_KEY?: string; EMAIL_REPLY_TO?: string; EMAIL?: SendEmailBinding }

const DEFAULT_FROM = 'BabySaleSeason <alerts@babysaleseason.com>';
const DEFAULT_REPLY_TO = 'hello@babysaleseason.com';

async function postJson(url: string, headers: Record<string, string>, body: unknown) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json', ...headers }, body: JSON.stringify(body) });
  const j = (await r.json().catch(() => ({}))) as Record<string, any>;
  if (!r.ok) throw new Error(`${new URL(url).hostname} ${r.status}: ${JSON.stringify(j).slice(0, 200)}`);
  return j;
}
const parseFrom = (from: string) => { const m = /^(.*)<([^>]+)>$/.exec(from.trim()); return m ? { name: m[1].trim().replace(/^"|"$/g, ''), email: m[2].trim() } : { name: '', email: from.trim() }; };

const ADAPTERS: Record<string, (env: EmailEnv, from: string, replyTo: string) => EmailSender | null> = {
  resend: (env, from, replyTo) => env.EMAIL_API_KEY ? { name: 'resend', send: async (m) => {
    const j = await postJson('https://api.resend.com/emails', { authorization: `Bearer ${env.EMAIL_API_KEY}` }, { from, to: [m.to], reply_to: replyTo, subject: m.subject, html: m.html, text: m.text, headers: m.headers });
    return { id: j.id };
  } } : null,
  postmark: (env, from, replyTo) => env.EMAIL_API_KEY ? { name: 'postmark', send: async (m) => {
    const j = await postJson('https://api.postmarkapp.com/email', { 'x-postmark-server-token': env.EMAIL_API_KEY! }, { From: from, To: m.to, ReplyTo: replyTo, Subject: m.subject, HtmlBody: m.html, TextBody: m.text, MessageStream: 'outbound', Headers: Object.entries(m.headers ?? {}).map(([Name, Value]) => ({ Name, Value })) });
    return { id: j.MessageID };
  } } : null,
  brevo: (env, from, replyTo) => env.EMAIL_API_KEY ? { name: 'brevo', send: async (m) => {
    const j = await postJson('https://api.brevo.com/v3/smtp/email', { 'api-key': env.EMAIL_API_KEY! }, { sender: parseFrom(from), to: [{ email: m.to }], replyTo: { email: replyTo }, subject: m.subject, htmlContent: m.html, textContent: m.text, headers: m.headers });
    return { id: j.messageId };
  } } : null,
  cloudflare: (env, from, replyTo) => env.EMAIL ? { name: 'cloudflare', send: async (m) => {
    const r = await env.EMAIL!.send({ from: parseFrom(from), to: m.to, replyTo, subject: m.subject, html: m.html, text: m.text, headers: m.headers });
    return { id: r?.messageId };
  } } : null,
};

/** The configured sender, or null when sending isn't set up (the default today). */
export function getEmailSender(env: EmailEnv): EmailSender | null {
  const make = ADAPTERS[(env.EMAIL_PROVIDER || '').trim().toLowerCase()];
  return make ? make(env, env.EMAIL_FROM || DEFAULT_FROM, env.EMAIL_REPLY_TO || DEFAULT_REPLY_TO) : null;
}
