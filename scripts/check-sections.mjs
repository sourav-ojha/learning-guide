#!/usr/bin/env node
// Checks that every `section` named on a reference exists in the cited page (audit finding D13,
// LESSONS L8). A section value is a ';'-separated list of section titles or numbers. The check is a
// normalised substring match of each title against the page text, so it proves the label exists,
// not that the cited section supports the sentence. Titles that cannot be checked (bare numbers,
// free text, PDFs) are skipped and counted.
//   node scripts/check-sections.mjs [--out research/out/sections.json]
// Section values that are not titles (lists of numbers, command-line options, symbol names) cannot be
// matched against page text. They are listed in research/sections-known-unchecked.json, which agents
// may not edit (RULES.md section 7); a human adds an entry when a new value is legitimately not a title.
// Exit 1 only when a page was fetched and a title is missing and is not in that list. Fetch failures
// are reported, not failed.
import fs from 'node:fs';
import { ROOT, loadAll } from './lib/content.mjs';
import { htmlToText } from './lib/anchors.mjs';

const args = process.argv.slice(2);
const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : null;

const knownPath = `${ROOT}/research/sections-known-unchecked.json`;
const known = new Set((fs.existsSync(knownPath) ? JSON.parse(fs.readFileSync(knownPath, 'utf8')) : []).map((k) => `${k.id}|${k.part}`));
const norm = (s) => String(s).toLowerCase().replace(/&amp;/g, '&').replace(/[‘’“”"'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

const byUrl = new Map();
for (const d of loadAll()) {
  for (const doc of [...d.documents, ...d.caseStudies]) {
    for (const r of doc.data?.references ?? []) {
      if (!r.section || !r.url) continue;
      if (!byUrl.has(r.url)) byUrl.set(r.url, []);
      byUrl.get(r.url).push({ file: doc.file, id: r.id, section: String(r.section) });
    }
  }
}

async function fetchPage(url) {
  try {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(30000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; learning-guide-sectioncheck/0.1)' } });
    if (!res.ok) return { error: `HTTP ${res.status}` };
    const type = res.headers.get('content-type') ?? '';
    if (!/text|html|xml/.test(type)) return { error: `unsupported content-type ${type}` };
    const body = await res.text();
    return { text: norm(/html|xml/.test(type) ? htmlToText(body) : body) };
  } catch (e) {
    return { error: String(e.cause?.code ?? e.name) };
  }
}

const queue = [...byUrl.keys()];
const missing = [], unverifiable = [];
let checked = 0, skipped = 0;
await Promise.all(Array.from({ length: 6 }, async () => {
  while (queue.length) {
    const url = queue.shift();
    const page = await fetchPage(url);
    for (const item of byUrl.get(url)) {
      if (page.error) { unverifiable.push({ url, ...item, reason: page.error }); continue; }
      for (const part of item.section.split(';')) {
        const title = norm(part.replace(/^\s*[\d.]+\s+/, '').replace(/\(.*?\)/g, ''));
        if (title.length < 4) { skipped++; continue; }
        checked++;
        if (!page.text.includes(title) && !known.has(`${item.id}|${part.trim()}`)) missing.push({ url, file: item.file, id: item.id, part: part.trim() });
      }
    }
  }
}));

if (out) { fs.mkdirSync(out.replace(/[^/]+$/, '') || '.', { recursive: true }); fs.writeFileSync(out, JSON.stringify({ checked, skipped, missing, unverifiable }, null, 1)); }
for (const m of missing) console.log(`MISS  ${m.file} [${m.id}] section not found: "${m.part}"\n      ${m.url}`);
console.log(`${checked} section title(s) checked: ${checked - missing.length} found, ${missing.length} missing, ${unverifiable.length} reference(s) unverifiable, ${skipped} part(s) skipped as not checkable`);
process.exit(missing.length ? 1 : 0);
