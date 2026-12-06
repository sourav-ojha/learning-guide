import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateTransitions } from '../scripts/lib/validate-core.mjs';
import { extractCitations, extractInternalLinks, stripCode } from '../scripts/lib/content.mjs';
import sanitizeHtml from 'sanitize-html';
import { preprocess, SANITIZE_OPTIONS } from '../site/src/lib/markdown.mjs';

const refs = [{ id: 'a' }, { id: 'b' }];
const pp = (body) => preprocess(body, { domain: 'net', references: refs, base: '/g/' });

test('citations become numbered Markdown links attached to the claim, with no raw HTML', () => {
  assert.equal(pp('A claim [@a].'), 'A claim[1](#ref-a "Reference 1").');
  assert.equal(pp('Two [@a][@b]'), 'Two[1](#ref-a "Reference 1")[2](#ref-b "Reference 2")');
  assert.equal(pp('x [@zzz]'), 'x[?](#ref-zzz "Reference zzz")');
  assert.ok(!/[<>]/.test(pp('A [@a] B [@b]')));
});

test('citation rewriting never eats Markdown structure', () => {
  assert.match(pp('```sh\necho hi\n```\n[@a] documents this'), /^```sh\necho hi\n```\n\[1\]/);
  assert.match(pp('- [@a] says so'), /^- \[1\]/);
  assert.match(pp('para.\n\n[@a] next'), /^para\.\n\n\[1\]/);
  assert.match(pp('| cell [@a] | other |'), /^\| cell\[1\]\(#ref-a "Reference 1"\) \| other \|$/);
});

test('the sanitizer removes everything outside the safe vocabulary', () => {
  const clean = (html) => sanitizeHtml(html, SANITIZE_OPTIONS);
  const gone = (html, re = /script|onerror|onclick|javascript|data:|iframe|svg|url\(|evil|<img|<details|<!--/i) => assert.ok(!re.test(clean(html)), `${html} -> ${clean(html)}`);
  gone('<script>alert(1)</script>');
  gone('<p><img src="x" onerror="alert(1)"></p>');
  gone('<p onclick="x()">a</p>');
  gone('<a href="javascript:alert(1)">x</a>');
  gone('<a href="JaVaScRiPt:alert(1)">x</a>');
  gone('<a href="&#106;avascript:alert(1)">x</a>');
  gone('<a href="java\tscript:alert(1)">x</a>');
  gone('<a href="data:text/html,x">x</a>');
  gone('<a href="//evil.example/">x</a>');
  gone('<a href="http://evil.example/">x</a>');
  gone('<iframe srcdoc="x"></iframe>');
  gone('<svg><a xlink:href="javascript:1"></a></svg>');
  gone('<span style="background:url(https://evil.example/x)">a</span>');
  gone('<a title="x> <script>alert(1)</script>" href="https://e.org/">x</a>', /<script/i);
  gone('<!-- c --><details><summary>x</summary></details>');
  const kept = clean('<h2 id="a">A</h2><p>x <a href="https://e.org/a?b=1&amp;c=2">l</a> <a href="#ref-a" title="Reference 1">1</a> <a href="/g/net/tcp/">t</a></p><pre class="astro-code" style="--shiki-light:#24292e;--shiki-dark:#adbac7;overflow-x:auto" tabindex="0" data-language="sh"><code><span class="line"><span style="--shiki-light:#000">ls &lt;dir&gt;</span></span></code></pre><table><thead><tr><th style="text-align:left">a</th></tr></thead></table>');
  for (const expected of ['<h2 id="a">', 'href="https://e.org/a?b=1&amp;c=2"', 'href="#ref-a"', 'title="Reference 1"', 'href="/g/net/tcp/"', '--shiki-light:#24292e', '--shiki-dark:#adbac7', 'class="line"', 'ls &lt;dir&gt;', 'text-align:left', 'data-language="sh"']) {
    assert.ok(kept.includes(expected), `${expected} missing in ${kept}`);
  }
});

test('code is never rewritten, including indented and unclosed fences', () => {
  assert.equal(pp('`[@a]` and `[x](topic:tcp)`'), '`[@a]` and `[x](topic:tcp)`');
  const listFence = '- step\n\n  ```sh\n  echo "[@not-a-ref]"\n  ```\n';
  assert.equal(pp(listFence), listFence);
  assert.deepEqual(extractCitations(listFence), []);
  const unclosed = 'text\n\n```\n[@a] [x](topic:tcp)\n';
  assert.equal(pp(unclosed), unclosed);
  assert.equal(stripCode('a\n~~~~\n[@a]\n~~~~\nb'), 'a\n\nb');
});

test('internal links are rewritten with base and domain', () => {
  assert.equal(pp('[T](topic:tcp)'), '[T](/g/net/tcp/)');
  assert.equal(pp('[T](topic:db/joins#x)'), '[T](/g/db/joins/#x)');
  assert.equal(pp('[G](glossary:mss)'), '[G](/g/net/glossary/#mss)');
  assert.equal(pp('[C](case:some-outage)'), '[C](/g/net/case-studies/some-outage/)');
});

test('malformed internal links are reported, not skipped', () => {
  const links = extractInternalLinks('[a](topic:Does_Not_Exist) [b](topic:tcp "T") [c]( topic:nope) [d](topic:db/x)');
  assert.deepEqual(links.map((l) => l.malformed ?? false), [true, true, false, false]);
  assert.deepEqual(links[3], { scheme: 'topic', domain: 'db', id: 'x' });
});

const t = (id, over = {}) => ({ id, status: 'draft', ...over });
const dom = (topics) => ({ id: 't', curriculum: { topics }, topics });

test('an empty previous curriculum is a baseline: topics need no justification', () => {
  const prev = new Map([['t', { topics: [] }]]);
  assert.deepEqual(validateTransitions([dom([t('a', { status: 'planned' })])], prev, { actor: 'automation' }).errors, []);
  for (const previous of [prev, new Map()]) {
    assert.ok(validateTransitions([dom([t('a', { status: 'published' })])], previous, { actor: 'automation' }).errors.some((e) => /may not add a topic as reviewed/.test(e)));
    assert.ok(validateTransitions([dom([t('a', { review: { by: 'bot', date: '2026-01-01' } })])], previous, { actor: 'automation' }).errors.some((e) => /review record/.test(e)));
  }
});

test('automation may not add or change review records', () => {
  const prev = new Map([['t', { topics: [t('a'), t('b', { status: 'reviewed', review: { by: 'me', date: '2026-01-01' } })] }]]);
  const forged = dom([t('a', { review: { by: 'bot', date: '2026-02-01' } }), t('b', { status: 'reviewed', review: { by: 'me', date: '2026-01-01' } })]);
  assert.ok(validateTransitions([forged], prev, { actor: 'automation' }).errors.some((e) => /may not add or change a review record/.test(e)));
  assert.deepEqual(validateTransitions([forged], prev, { actor: 'human' }).errors, []);
  const unchanged = dom([t('a'), t('b', { status: 'reviewed', review: { by: 'me', date: '2026-01-01' } })]);
  assert.deepEqual(validateTransitions([unchanged], prev, { actor: 'automation' }).errors, []);
});

import { callouts } from '../site/src/lib/markdown.mjs';
test('callouts: markers become styled boxes, EXPECTED collapses, unknown markers and plain quotes are left alone', () => {
  const clean = (html) => callouts(sanitizeHtml(html, SANITIZE_OPTIONS));
  const tip = clean('<blockquote>\n<p>[!TIP]\nPredict first.</p>\n</blockquote>');
  assert.match(tip, /^<blockquote class="callout callout-tip"><p class="callout-title">Tip<\/p><p>Predict first.<\/p>\s*<\/blockquote>$/);
  const exp = clean('<blockquote>\n<p>[!EXPECTED]</p>\n<pre><code>x</code></pre>\n</blockquote>');
  assert.match(exp, /^<details class="expected"><summary>Show the expected result<\/summary>\s*<pre><code>x<\/code><\/pre>\s*<\/details>$/);
  assert.equal(clean('<blockquote>\n<p>plain</p>\n</blockquote>'), '<blockquote>\n<p>plain</p>\n</blockquote>');
  assert.equal(clean('<blockquote>\n<p>[!BOGUS] x</p>\n</blockquote>'), '<blockquote>\n<p>[!BOGUS] x</p>\n</blockquote>');
  assert.doesNotMatch(clean('<p class="evil">x</p>'), /evil/);
  assert.doesNotMatch(clean('<details open ontoggle="x()"><summary>a</summary></details>'), /details|ontoggle/);
});
