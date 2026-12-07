#!/usr/bin/env node
// Trusted, non-LLM step that runs before the independent review. It downloads the pages cited by the changed
// documents as plain text, so the reviewer can Read and Grep the real wording instead of relying on a fetch
// tool that summarises (a summary is where "partial" and "unverifiable" noise comes from).
//   node scripts/research/prefetch-sources.mjs [--pr-dir pr] [--changed research/out/changed-files.txt] [--out research/out/sources]
// Only hosts listed in research/sources.yaml (trusted_hosts of any domain) are fetched; everything else is
// listed as skipped. Pages are capped in size. Failures are recorded, never fatal.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, readYaml, parseFrontmatter } from '../lib/content.mjs';
import { htmlToText } from '../lib/anchors.mjs';
import { getPage } from '../lib/page-cache.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(n) ? args[args.indexOf(n) + 1] : d);
const prDir = path.resolve(ROOT, opt('--pr-dir', 'pr'));
const changed = path.resolve(ROOT, opt('--changed', 'research/out/changed-files.txt'));
const outDir = path.resolve(ROOT, opt('--out', 'research/out/sources'));
const MAX_CHARS = 400_000;
const MAX_PAGES = 40;

const cfg = readYaml(path.join(ROOT, 'research/sources.yaml'));
const trusted = new Set(Object.values(cfg.domains ?? {}).flatMap((d) => (d.trusted_hosts ?? []).map((h) => h.host)));

const files = fs.readFileSync(changed, 'utf8').split('\n').filter((f) => /^domains\/.+\.md$/.test(f));
const refs = new Map(); // url -> [{file, id, section}]
for (const f of files) {
  const p = path.join(prDir, f);
  if (!fs.existsSync(p)) continue;
  const { data } = parseFrontmatter(fs.readFileSync(p, 'utf8'));
  for (const r of data?.references ?? []) {
    if (!r?.url) continue;
    if (!refs.has(r.url)) refs.set(r.url, []);
    refs.get(r.url).push({ file: f, id: r.id, section: r.section ?? null });
  }
}

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
const index = [];
let n = 0;
for (const [url, uses] of refs) {
  const entry = { url, cited_by: uses, file: null, status: 'ok' };
  let host = '';
  try { const u = new URL(url); host = u.hostname; if (u.protocol !== 'https:') throw new Error('not https'); } catch { entry.status = 'skipped: not an https URL'; index.push(entry); continue; }
  if (!trusted.has(host)) { entry.status = `skipped: ${host} is not in research/sources.yaml trusted_hosts`; index.push(entry); continue; }
  if (n >= MAX_PAGES) { entry.status = 'skipped: page limit reached'; index.push(entry); continue; }
  n++;
  const page = await getPage(url);
  if (page.error) { entry.status = `failed: ${page.error}`; index.push(entry); continue; }
  let text = /html|xml/.test(page.type) ? htmlToText(page.body) : page.body;
  if (text.length > MAX_CHARS) { text = text.slice(0, MAX_CHARS); entry.status = `truncated at ${MAX_CHARS} characters`; }
  entry.file = `${String(n).padStart(2, '0')}-${host.replace(/[^a-z0-9.-]/g, '')}.txt`;
  fs.writeFileSync(path.join(outDir, entry.file), `SOURCE: ${url}\n\n${text}\n`);
  index.push(entry);
}
fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify(index, null, 2));
for (const e of index) console.log(`${e.status.padEnd(10).slice(0, 60)} ${e.file ?? '-'} ${e.url}`);
console.log(`${index.filter((e) => e.file).length}/${index.length} cited pages saved to ${path.relative(ROOT, outDir)}`);
