#!/usr/bin/env node
// Checks that every reference URL in the content still resolves. Network-dependent, so it is
// a scheduled report, not a pull-request gate.
//   node scripts/check-references.mjs [--out research/out/references.json]
// Exit 1 only for definitive failures (404/410). Timeouts and 403s (bot blocking) are warnings.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, loadAll } from './lib/content.mjs';

const args = process.argv.slice(2);
const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : null;
const urls = new Map();
for (const d of loadAll()) {
  for (const doc of [...d.documents, ...d.caseStudies]) {
    for (const r of doc.data?.references ?? []) {
      if (!urls.has(r.url)) urls.set(r.url, []);
      urls.get(r.url).push(doc.file);
    }
  }
}

async function check(url) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(url, { method, redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; learning-guide-linkcheck/0.1)' } });
      if (res.ok) return { status: res.status, ok: true };
      // Some servers answer HEAD with 404/405 only; a URL is declared dead on the GET result alone.
      if (method === 'GET') return { status: res.status, ok: false, dead: res.status === 404 || res.status === 410 };
    } catch (e) {
      if (method === 'GET') return { status: null, ok: false, error: String(e.cause?.code ?? e.name) };
    }
  }
}

const queue = [...urls.keys()];
const results = [];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const url = queue.shift();
      results.push({ url, files: urls.get(url), ...(await check(url)) });
    }
  }),
);
results.sort((a, b) => a.url.localeCompare(b.url));
const dead = results.filter((r) => r.dead);
const unsure = results.filter((r) => !r.ok && !r.dead);
for (const r of unsure) console.log(`warn  ${r.url} -> ${r.status ?? r.error} (${r.files[0]})`);
for (const r of dead) console.log(`DEAD  ${r.url} -> ${r.status} (${r.files.join(', ')})`);
console.log(`${results.length} reference URL(s): ${results.length - dead.length - unsure.length} ok, ${unsure.length} unverifiable, ${dead.length} dead`);
if (out) {
  fs.mkdirSync(path.dirname(path.resolve(ROOT, out)), { recursive: true });
  fs.writeFileSync(path.resolve(ROOT, out), JSON.stringify({ checked: new Date().toISOString(), dead, unverifiable: unsure }, null, 2) + '\n');
}
process.exit(dead.length ? 1 : 0);
