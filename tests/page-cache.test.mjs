import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

process.env.PAGE_CACHE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'page-cache-'));
const { getPage } = await import('../scripts/lib/page-cache.mjs');

let hits = {};
const server = http.createServer((req, res) => {
  hits[req.url] = (hits[req.url] ?? 0) + 1;
  if (req.url === '/missing') { res.writeHead(404); return res.end('no'); }
  if (req.url === '/bin') { res.writeHead(200, { 'content-type': 'image/png' }); return res.end('x'); }
  res.writeHead(200, { 'content-type': 'text/html' });
  setTimeout(() => res.end('<h1>Hello</h1>'), 20);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
test.after(() => server.close());

test('a page is fetched once and then served from the cache', async () => {
  const a = await getPage(`${base}/page`);
  const b = await getPage(`${base}/page`);
  assert.equal(a.body, '<h1>Hello</h1>');
  assert.deepEqual(a, b);
  assert.equal(hits['/page'], 1);
});

test('concurrent requests for one URL share one fetch', async () => {
  const pages = await Promise.all([1, 2, 3, 4].map(() => getPage(`${base}/shared`)));
  assert.ok(pages.every((p) => p.body === '<h1>Hello</h1>'));
  assert.equal(hits['/shared'], 1);
});

test('errors and non-text content are reported and never cached', async () => {
  assert.deepEqual(await getPage(`${base}/missing`), { error: 'HTTP 404' });
  assert.match((await getPage(`${base}/bin`)).error, /unsupported content-type/);
  await getPage(`${base}/missing`);
  assert.equal(hits['/missing'], 2);
});
