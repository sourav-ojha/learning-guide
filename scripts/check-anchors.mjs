#!/usr/bin/env node
// Checks that every claim anchor (a verbatim quote stored on a reference) is still present on the
// cited page, and lists references whose verify_by date has passed. Network-dependent, so it is a
// scheduled report, not a pull-request gate.
//   node scripts/check-anchors.mjs [--out research/out/anchors.json] [--today YYYY-MM-DD]
// Exit 1 only when a page was fetched successfully and a quote is missing (the source changed or the
// quote was mistyped). Fetch failures are reported as unverifiable and do not fail the run.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadAll } from './lib/content.mjs';
import { htmlToText, quoteFound, staleReferences } from './lib/anchors.mjs';

const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const out = opt('--out');
const today = opt('--today') ?? new Date().toISOString().slice(0, 10);

const domains = loadAll();
const byUrl = new Map(); // url -> [{file, id, anchor}]
for (const d of domains) {
  for (const doc of [...d.documents, ...d.caseStudies]) {
    for (const r of doc.data?.references ?? []) {
      for (const a of r.anchors ?? []) {
        if (!byUrl.has(r.url)) byUrl.set(r.url, []);
        byUrl.get(r.url).push({ file: doc.file, id: r.id, anchor: a });
      }
    }
  }
}

async function fetchText(url) {
  try {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(30000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; learning-guide-anchorcheck/0.1)' } });
    if (!res.ok) return { error: `HTTP ${res.status}` };
    const type = res.headers.get('content-type') ?? '';
    if (!/text|html|xml/.test(type)) return { error: `unsupported content-type ${type}` };
    const body = await res.text();
    return { text: /html|xml/.test(type) ? htmlToText(body) : body };
  } catch (e) {
    return { error: String(e.cause?.code ?? e.name) };
  }
}

const queue = [...byUrl.keys()];
const missing = [];
const unverifiable = [];
let checked = 0;
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) {
      const url = queue.shift();
      const page = await fetchText(url);
      for (const item of byUrl.get(url)) {
        if (page.error) { unverifiable.push({ url, ...item, reason: page.error }); continue; }
        checked++;
        if (!quoteFound(page.text, item.anchor.quote)) missing.push({ url, ...item });
      }
    }
  }),
);

const stale = staleReferences(domains, today);
for (const u of unverifiable) console.log(`warn  ${u.file} [${u.id}] ${u.url} -> ${u.reason}`);
for (const s of stale) console.log(`STALE ${s.file} [${s.id}] verify_by ${s.verify_by}${s.volatility ? ` (${s.volatility})` : ''}`);
for (const m of missing) console.log(`MISS  ${m.file} [${m.id}] quote not found: "${m.anchor.quote}"\n      supports: ${m.anchor.supports}`);
const total = [...byUrl.values()].reduce((n, v) => n + v.length, 0);
console.log(`${total} anchor(s): ${checked - missing.length} found, ${missing.length} missing, ${unverifiable.length} unverifiable; ${stale.length} reference(s) past verify_by`);
if (out) {
  fs.mkdirSync(path.dirname(path.resolve(ROOT, out)), { recursive: true });
  fs.writeFileSync(path.resolve(ROOT, out), JSON.stringify({ checked: new Date().toISOString(), missing, unverifiable, stale }, null, 2) + '\n');
}
process.exit(missing.length ? 1 : 0);
