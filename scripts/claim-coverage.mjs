#!/usr/bin/env node
// Report-only: lists risky sentences (number with unit, default, limit, must/should/never wording next
// to a citation) that no anchor on a cited reference appears to back. Offline, deterministic, never
// fails the build. It measures the gap the per-reference anchor gate cannot see.
//   node scripts/claim-coverage.mjs [--out research/out/claim-coverage.json] [--threshold 0.5] [--top 15]
import fs from 'node:fs';
import path from 'node:path';
import { loadAll } from './lib/content.mjs';
import { claimCoverage } from './lib/anchors.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const out = opt('--out', null);
const threshold = Number(opt('--threshold', 0.5));
const top = Number(opt('--top', 15));

const files = [];
let total = 0, covered = 0;
for (const d of loadAll()) {
  for (const doc of [...d.documents, ...d.caseStudies]) {
    const c = claimCoverage(doc.body ?? '', doc.data?.references, threshold);
    total += c.total; covered += c.covered;
    if (c.uncovered.length) files.push({ file: doc.file, total: c.total, uncovered: c.uncovered });
  }
}
files.sort((a, b) => b.uncovered.length - a.uncovered.length || a.file.localeCompare(b.file));
const gap = total - covered;
console.log(`${total} risky sentence(s): ${covered} appear backed by an anchor, ${gap} do not (threshold ${threshold}); ${files.length} document(s) affected`);
for (const f of files.slice(0, top)) console.log(`  ${String(f.uncovered.length).padStart(3)}  ${f.file}  (of ${f.total})`);
if (out) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({ threshold, total, covered, gap, files }, null, 2) + '\n');
}
