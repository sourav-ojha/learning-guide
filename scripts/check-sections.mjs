#!/usr/bin/env node
// Checks that every `section` named on a reference exists in the cited page (audit finding D13,
// LESSONS L8). A section value is a ';'-separated list of section titles or numbers. The check is a
// match against the page's headings (h1-h6, RFC heading spans, bold/dt sub-headings, column-0 and numbered
// lines of plain-text pages): a title must equal a heading or be its leading words, a number prefix is
// ignored, and a bare section number is checked against the RFC's section anchor. Command-line options match
// the page's option anchors; code identifiers (tcp_reset(), CURLE_...) must occur on the page. The check proves the label
// is a real section, not that the section supports the sentence. Titles that cannot be checked are skipped and counted.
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
const stripNum = (s) => s.replace(/^((\d+|[a-z]) )+(?=[a-z])/, '').replace(/^appendix [a-z] /, '');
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
    const isHtml = /html|xml/.test(type);
    // Heading-like elements: <h1>-<h6>, RFC <span class="hN">, and the <b>/<strong>/<dt>/<summary> sub-headings
    // that man pages and reference docs use. A title must equal one of these (number prefix ignored), or be
    // its leading words, so a phrase that merely occurs in running text no longer passes.
    const headings = isHtml ? [...body.matchAll(/<((?:h[1-6]|b|strong|dt|summary)\b[^>]*|span[^>]*class="h[1-6]"[^>]*)>((?:[^<]|<(?!\/?(?:h[1-6]|dt|dd|summary|pre|p|li|tr|div)\b)[^>]*>)*?)<\/(?:h[1-6]|b|strong|dt|summary|span)>/gi)]
      .flatMap((m) => { const raw = htmlToText(m[2]); return [raw, ...(raw.includes(', ') ? raw.split(', ') : [])].map((x) => stripNum(norm(x))); }).filter((h) => h && h.length <= 140) : [];
    // Plain-text RFCs and man pages: body text is indented, so a line starting in column 0 is a heading, and
    // so is a numbered line at any indentation ("   4.2.3.6  TCP Keep-Alives").
    if (!isHtml || /<pre\b/i.test(body)) {
      const plain = isHtml ? htmlToText(body.replace(/<(?:pre|hr|br|p|div)\b[^>]*>/gi, '\n')) : body;
      for (const line of plain.split('\n')) if (/^\S.{2,90}$/.test(line) || /^\s{1,12}\d+(\.\d+)*\.?\s{1,3}[A-Z]\S.{2,90}$/.test(line)) headings.push(stripNum(norm(line)));
    }
    const names = new Set([...body.matchAll(/\b(?:name|id)="([^"]+)"|class="nroffip">(-[^<\s]+)/g)].map((m) => m[1] ?? m[2]));
    const anchors = new Set([...body.matchAll(/\bid="section-([\d.]+?)"/g)].map((m) => m[1]));
    return { text: norm(isHtml ? htmlToText(body) : body), headings, anchors, names };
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
        const label = part.trim();
        // A code identifier (tcp_reset(), CURLE_..., IdleTimeoutCount) is a symbol, not a heading: it must occur on the page.
        const isSymbol = /^[A-Za-z_][A-Za-z0-9_]*(\(\))?(\s*\(\d+\))?$/.test(label) && /[_]|\(\)|[a-z][A-Z]/.test(label);
        const title = stripNum(norm(label.replace(/\(.*?\)/g, '')));
        const titleKeepParens = stripNum(norm(label));
        if (!/[a-z]/.test(title)) {   // a bare section number: check the RFC's section anchor when the page has them
          const num = part.trim().replace(/\.$/, '');
          if (/^\d+(\.\d+)*$/.test(num) && page.anchors.size) { checked++; if (!page.anchors.has(num) && !known.has(`${item.id}|${part.trim()}`)) missing.push({ url, file: item.file, id: item.id, part: part.trim() }); } else skipped++;
          continue;
        }
        if (title.length < 4) { skipped++; continue; }
        checked++;
        const hit = (t) => page.headings.some((h) => h === t || h.startsWith(`${t} `) || (h.length >= 30 && t.startsWith(h))); // last: a long heading wrapped across lines
        const flags = label.split(/,\s*/);
        const isFlags = flags.every((f) => /^--?[A-Za-z0-9][\w.-]*$/.test(f)); // command-line options: anchored by name, not heading text
        const inHeading = (isFlags && flags.every((f) => page.names.has(f))) || (isSymbol ? page.text.includes(norm(label.replace(/\(.*?\)/g, ''))) : hit(title) || hit(titleKeepParens));
        if (!inHeading && !known.has(`${item.id}|${part.trim()}`)) missing.push({ url, file: item.file, id: item.id, part: part.trim() });
      }
    }
  }
}));

if (out) { fs.mkdirSync(out.replace(/[^/]+$/, '') || '.', { recursive: true }); fs.writeFileSync(out, JSON.stringify({ checked, skipped, missing, unverifiable }, null, 1)); }
for (const m of missing) console.log(`MISS  ${m.file} [${m.id}] section not found: "${m.part}"\n      ${m.url}`);
console.log(`${checked} section title(s) checked: ${checked - missing.length} found, ${missing.length} missing, ${unverifiable.length} reference(s) unverifiable, ${skipped} part(s) skipped as not checkable`);
process.exit(missing.length ? 1 : 0);
