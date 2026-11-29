import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateTransitions } from '../scripts/lib/validate-core.mjs';
import { extractCitations, extractInternalLinks, stripCode } from '../scripts/lib/content.mjs';
import { preprocess, unsafeHtmlReasons } from '../site/src/lib/markdown.mjs';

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

test('rendered HTML outside the safe vocabulary is rejected', () => {
  const bad = (html) => assert.ok(unsafeHtmlReasons(html).length > 0, html);
  bad('<script>alert(1)</script>');
  bad('<p><img src="x" onerror="alert(1)"></p>');
  bad('<p onclick="x()">a</p>');
  bad('<a href="javascript:alert(1)">x</a>');
  bad('<a href="JaVaScRiPt:alert(1)">x</a>');
  bad('<a href="&#106;avascript:alert(1)">x</a>');
  bad('<a href="data:text/html,x">x</a>');
  bad('<a href="//evil.example/">x</a>');
  bad('<a href="http://plain.example/">x</a>');
  bad('<iframe srcdoc="x"></iframe>');
  bad('<svg><a xlink:href="javascript:1"></a></svg>');
  bad('<span style="background:url(https://x)">a</span>');
  bad('<!-- c --><p>a</p>');
  bad('<details><summary>x</summary></details>');
  assert.deepEqual(unsafeHtmlReasons('<h2 id="a">A</h2><p>x <a href="https://e.org/a?b=1&amp;c=2">l</a> <a href="#ref-a" title="Reference 1">1</a> <a href="/g/net/tcp/">t</a></p><pre class="astro-code" style="--shiki-light:#fff;overflow-x:auto" tabindex="0" data-language="sh"><code><span class="line"><span style="--shiki-light:#000">ls &lt;dir&gt;</span></span></code></pre><table><thead><tr><th style="text-align:left">a</th></tr></thead></table>'), []);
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
});

test('automation may not add or change review records', () => {
  const prev = new Map([['t', { topics: [t('a'), t('b', { status: 'reviewed', review: { by: 'me', date: '2026-01-01' } })] }]]);
  const forged = dom([t('a', { review: { by: 'bot', date: '2026-02-01' } }), t('b', { status: 'reviewed', review: { by: 'me', date: '2026-01-01' } })]);
  assert.ok(validateTransitions([forged], prev, { actor: 'automation' }).errors.some((e) => /may not add or change a review record/.test(e)));
  assert.deepEqual(validateTransitions([forged], prev, { actor: 'human' }).errors, []);
  const unchanged = dom([t('a'), t('b', { status: 'reviewed', review: { by: 'me', date: '2026-01-01' } })]);
  assert.deepEqual(validateTransitions([unchanged], prev, { actor: 'automation' }).errors, []);
});
