#!/usr/bin/env node
// Export the babysaleseason-clicks D1 tables to data/d1-backup/<YYYY-MM-DD>.json.
// Source of rows (first that applies):
//   --from <dump.json>   a JSON file shaped {"d1": {"<table>": [rows...]}} (e.g. read via the Cloudflare MCP)
//   CLOUDFLARE_API_TOKEN (+ optional CLOUDFLARE_ACCOUNT_ID)   Cloudflare REST API, needs "D1: Read"
// Privacy: columns whose names look personal (email, name, ip, user agent, cookie, phone, address) are dropped,
// and any remaining value that looks like an email address is replaced with "[redacted-email]".
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DB_ID = 'bfae9cf0-c5e1-42e9-9a2e-2cb878b891b9';
const DB_NAME = 'babysaleseason-clicks';
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID || '43bb1fa24b0724245b187b21603e8fc0';
const SENSITIVE_COL = /(e-?mail|(^|_)(first_|last_|full_|user_)?name$|(^|_)ip(_|$)|ip_?addr|user_?agent|^ua$|cookie|phone|address|password|token|secret)/i;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const date = process.env.BACKUP_DATE || new Date().toLocaleDateString('en-CA');

async function viaApi() {
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!token) throw new Error('no row source: pass --from <dump.json> or set CLOUDFLARE_API_TOKEN (D1 Read)');
  const q = async (sql) => {
    const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database/${DB_ID}/query`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ sql }) });
    const j = await r.json();
    if (!r.ok || !j.success) throw new Error(`D1 query failed (HTTP ${r.status}): ${JSON.stringify(j.errors || j).slice(0, 300)}`);
    return j.result[0].results;
  };
  const tables = (await q("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name")).map((t) => t.name);
  const d1 = {};
  for (const t of tables) d1[t] = await q(`SELECT * FROM "${t}"`);
  return d1;
}

const i = process.argv.indexOf('--from');
const d1 = i > 0 ? JSON.parse(fs.readFileSync(process.argv[i + 1], 'utf8')).d1 : await viaApi();
if (!d1 || typeof d1 !== 'object') throw new Error('dump has no "d1" object');

const out = { database: DB_NAME, database_id: DB_ID, exported_at: new Date().toISOString(), tables: {} };
let redacted = 0;
for (const [name, rows] of Object.entries(d1).sort()) {
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const keep = cols.filter((c) => !SENSITIVE_COL.test(c));
  const dropped = cols.filter((c) => SENSITIVE_COL.test(c));
  const clean = rows.map((r) => Object.fromEntries(keep.map((c) => {
    let v = r[c];
    if (typeof v === 'string' && EMAIL.test(v)) { redacted++; v = v.replace(EMAIL, '[redacted-email]'); }
    EMAIL.lastIndex = 0;
    return [c, v];
  })));
  clean.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  out.tables[name] = { columns: keep, dropped_columns: dropped, row_count: clean.length, rows: clean };
}
const dir = path.join(ROOT, 'data', 'd1-backup');
fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, `${date}.json`);
fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n');
console.log(`D1 export -> ${path.relative(ROOT, file)}: ` + Object.entries(out.tables).map(([n, t]) => `${n}=${t.row_count} rows${t.dropped_columns.length ? ` (dropped ${t.dropped_columns.join(',')})` : ''}`).join(', ') + (redacted ? `; redacted ${redacted} email-like values` : ''));
