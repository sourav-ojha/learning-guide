// Shared page fetch for the source checkers (check-anchors, check-sections). Both read every cited
// source page; fetching it once per run and reusing it from a small on-disk cache halves the network
// time and the chance of a flaky fetch changing one check's result but not the other's.
//   - Only successful HTML/text pages are cached; errors are always retried.
//   - Entries expire after PAGE_CACHE_TTL_MIN minutes (default 120), so a weekly run never sees stale pages.
//   - PAGE_CACHE=off disables the cache; PAGE_CACHE_DIR overrides the location (default research/out/page-cache).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT } from './content.mjs';

const dir = process.env.PAGE_CACHE_DIR ?? path.join(ROOT, 'research/out/page-cache');
const enabled = process.env.PAGE_CACHE !== 'off';
const ttlMs = Number(process.env.PAGE_CACHE_TTL_MIN ?? 120) * 60_000;
const inflight = new Map();

const file = (url) => path.join(dir, crypto.createHash('sha1').update(url).digest('hex') + '.json');

function readCache(url) {
  if (!enabled) return null;
  try {
    const f = file(url);
    if (Date.now() - fs.statSync(f).mtimeMs > ttlMs) return null;
    const hit = JSON.parse(fs.readFileSync(f, 'utf8'));
    return hit.url === url ? hit : null;
  } catch { return null; }
}

async function download(url) {
  try {
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(30000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; learning-guide-sourcecheck/0.1)' } });
    if (!res.ok) return { error: `HTTP ${res.status}` };
    const type = res.headers.get('content-type') ?? '';
    if (!/text|html|xml/.test(type)) return { error: `unsupported content-type ${type}` };
    return { url, type, body: await res.text() };
  } catch (e) {
    return { error: String(e.cause?.code ?? e.name) };
  }
}

// Returns { url, type, body } or { error }. Concurrent calls for one URL share a single request.
export function getPage(url) {
  const cached = readCache(url);
  if (cached) return Promise.resolve(cached);
  if (!inflight.has(url)) {
    inflight.set(url, download(url).then((page) => {
      if (enabled && !page.error) {
        try { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(file(url), JSON.stringify(page)); } catch { /* cache is best-effort */ }
      }
      inflight.delete(url);
      return page;
    }));
  }
  return inflight.get(url);
}
