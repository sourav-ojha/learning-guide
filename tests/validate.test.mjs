import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateDomains, validateTransitions, loadAnchorBaseline } from '../scripts/lib/validate-core.mjs';
import { extractCitations, extractInternalLinks, extractSections, parseFrontmatter, loadAll, loadRegistry } from '../scripts/lib/content.mjs';

const topic = (id, over = {}) => ({
  id,
  title: `Topic ${id}`,
  summary: 'A summary that is long enough to pass the schema.',
  track: 'core',
  tier: 'foundation',
  difficulty: 'basic',
  importance: 'essential',
  status: 'planned',
  objectives: ['Understand the first thing', 'Understand the second thing'],
  prerequisites: [],
  related: [],
  expected_material: ['notes', 'guide'],
  ...over,
});
const ref = { id: 'rfc1', title: 'RFC One', url: 'https://example.org/rfc1', accessed: '2026-01-02' };
const filler = 'This sentence exists so that the section is not treated as an empty stub by the validator. [@rfc1]';
const body = (headings) => headings.map((h) => `## ${h}\n\n${filler}\n`).join('\n');
const NOTES = ['Core ideas', 'Key mechanisms', 'Facts worth remembering', 'Common misconceptions', 'Practical implications', 'Terminology'];
const GUIDE = ['Why it matters', 'How it works', 'Practical examples', 'Failure modes', 'Trade-offs', 'Troubleshooting', 'Related topics'];
const doc = (topicId, type, over = {}) => ({
  file: `domains/t/topics/${topicId}/${type}.md`,
  topicDir: topicId,
  type,
  data: { domain: 't', topic: topicId, type, title: 'Test doc', updated: '2026-01-02', references: [ref] },
  body: body(type === 'notes' ? NOTES : GUIDE),
  ...over,
});
const domain = (topics, documents = [], extra = {}) => ({
  id: 't',
  meta: { id: 't', title: 'Test', description: 'A test domain used by unit tests.', tracks: [{ id: 'core', title: 'Core', description: 'x' }] },
  curriculum: { topics, ...(extra.curriculum ?? {}) },
  topics,
  glossary: extra.glossary ?? { terms: [] },
  documents,
  caseStudies: extra.caseStudies ?? [],
  strayFiles: [],
});
const run = (d) => validateDomains([d]);
const has = (list, re) => list.some((m) => re.test(m));

test('repository content is valid', () => {
  const { errors } = validateDomains(loadAll(), { registry: loadRegistry(), anchorBaseline: loadAnchorBaseline() });
  assert.deepEqual(errors, []);
});

test('a planned topic with no documents is valid', () => {
  assert.deepEqual(run(domain([topic('a')])).errors, []);
});

test('a draft topic with notes and guide is valid', () => {
  const d = domain([topic('a', { status: 'draft' })], [doc('a', 'notes'), doc('a', 'guide')]);
  assert.deepEqual(run(d).errors, []);
});

test('maturity must match content on disk', () => {
  assert.ok(has(run(domain([topic('a', { status: 'draft' })])).errors, /requires notes\.md/));
  assert.ok(has(run(domain([topic('a')], [doc('a', 'notes')])).errors, /status is "planned" but documents exist/));
  assert.ok(has(run(domain([topic('a', { status: 'reviewed' })], [doc('a', 'notes'), doc('a', 'guide')])).errors, /requires a human "review" record/));
});

test('classification values are checked independently', () => {
  assert.ok(has(run(domain([topic('a', { difficulty: 'hard' })])).errors, /difficulty/));
  assert.ok(has(run(domain([topic('a', { importance: 'critical' })])).errors, /importance/));
  assert.deepEqual(run(domain([topic('a', { difficulty: 'expert', importance: 'essential' })])).errors, []);
});

test('relationships: unknown ids, ordering, duplicates', () => {
  assert.ok(has(run(domain([topic('a', { prerequisites: ['zzz'] })])).errors, /unknown prerequisite/));
  assert.ok(has(run(domain([topic('a', { related: ['zzz'] })])).errors, /unknown related/));
  assert.ok(has(run(domain([topic('a', { prerequisites: ['b'] }), topic('b')])).errors, /appears later in the learning order/));
  assert.ok(has(run(domain([topic('a'), topic('a')])).errors, /duplicate topic id/));
  assert.ok(has(run(domain([topic('a'), topic('b', { title: 'topic A' })])).errors, /same title/));
  assert.ok(has(run(domain([topic('a', { track: 'nope' })])).errors, /unknown track/));
});

test('documents: required sections, order and stubs', () => {
  const t = [topic('a', { status: 'draft' })];
  const missing = doc('a', 'guide', { body: body(GUIDE.filter((h) => h !== 'Failure modes')) });
  assert.ok(has(run(domain(t, [doc('a', 'notes'), missing])).errors, /missing required section "## Failure modes"/));
  const swapped = doc('a', 'notes', { body: body([NOTES[1], NOTES[0], ...NOTES.slice(2)]) });
  assert.ok(has(run(domain(t, [swapped, doc('a', 'guide')])).errors, /out of order/));
  const stub = doc('a', 'notes', { body: body(NOTES).replace(filler, 'todo [@rfc1]') });
  assert.ok(has(run(domain(t, [stub, doc('a', 'guide')])).errors, /empty or a stub/));
});

test('documents: citations and references must match both ways', () => {
  const t = [topic('a', { status: 'draft' })];
  const dangling = doc('a', 'notes', { body: body(NOTES) + '\nA claim. [@nope]\n' });
  assert.ok(has(run(domain(t, [dangling, doc('a', 'guide')])).errors, /citation \[@nope\] has no matching reference/));
  const uncited = doc('a', 'notes');
  uncited.data = { ...uncited.data, references: [ref, { ...ref, id: 'rfc2', url: 'https://example.org/rfc2' }] };
  assert.ok(has(run(domain(t, [uncited, doc('a', 'guide')])).errors, /reference "rfc2" is never cited/));
  const http = doc('a', 'notes');
  http.data = { ...http.data, references: [{ ...ref, url: 'http://example.org/x' }] };
  assert.ok(has(run(domain(t, [http, doc('a', 'guide')])).errors, /schema/));
  const noRefs = doc('a', 'notes');
  noRefs.data = { ...noRefs.data, references: [] };
  assert.ok(has(run(domain(t, [noRefs, doc('a', 'guide')])).errors, /schema/));
});

test('documents: an uncited evidence section is a warning', () => {
  const t = [topic('a', { status: 'draft' })];
  const g = doc('a', 'guide', { body: body(GUIDE).replace(`## How it works\n\n${filler}`, '## How it works\n\nA long enough paragraph that states mechanisms without any supporting citation at all.') });
  const r = run(domain(t, [doc('a', 'notes'), g]));
  assert.deepEqual(r.errors, []);
  assert.ok(has(r.warnings, /"## How it works" makes technical claims but has no citation/));
});

test('documents: internal links must resolve; code is ignored', () => {
  const t = [topic('a', { status: 'draft' }), topic('b')];
  const good = doc('a', 'notes', { body: body(NOTES) + '\nSee [B](topic:b).\n\n```\n[x](topic:ghost) [@ghost]\n```\n' });
  assert.deepEqual(run(domain(t, [good, doc('a', 'guide')])).errors, []);
  const bad = doc('a', 'notes', { body: body(NOTES) + '\nSee [C](topic:c), [g](glossary:nope), [s](case:nope).\n' });
  const errors = run(domain(t, [bad, doc('a', 'guide')])).errors;
  assert.ok(has(errors, /broken internal link topic:c/));
  assert.ok(has(errors, /broken internal link glossary:nope/));
  assert.ok(has(errors, /broken internal link case:nope/));
});

test('documents: raw HTML and unsafe link schemes are rejected', () => {
  const t = [topic('a', { status: 'draft' })];
  const withBody = (extra) => run(domain(t, [doc('a', 'notes', { body: body(NOTES) + extra }), doc('a', 'guide')])).errors;
  assert.ok(has(withBody('\n<script>alert(1)</script>\n'), /raw HTML is not allowed/));
  assert.ok(has(withBody('\n<img src=x onerror=alert(1)>\n'), /raw HTML is not allowed/));
  assert.ok(has(withBody('\n[x](javascript:alert(1))\n'), /link scheme "javascript:" is not allowed/));
  assert.ok(has(withBody('\n[x](http://example.org/)\n'), /link scheme "http:" is not allowed/));
  assert.ok(has(withBody('\n[x]: javascript:alert(1)\n'), /reference-style link definitions/));
  assert.deepEqual(withBody('\nUse `<details>` or 2 < 3 and 5 > 4, see <https://example.org/a> and [x](https://example.org/).\n\n```html\n<b>ok</b>\n```\n'), []);
});

test('documents: frontmatter must agree with location', () => {
  const t = [topic('a', { status: 'draft' })];
  const wrong = doc('a', 'notes');
  wrong.data = { ...wrong.data, topic: 'b' };
  assert.ok(has(run(domain(t, [wrong, doc('a', 'guide')])).errors, /frontmatter topic "b" != directory "a"/));
  assert.ok(has(run(domain([topic('a')], [doc('ghost', 'notes')])).errors, /is not a topic id/));
});

test('glossary: duplicates and unknown topics', () => {
  const g = { terms: [
    { id: 'mss', term: 'MSS', definition: 'Maximum segment size of a TCP segment payload.', topics: ['zzz'] },
    { id: 'mss2', term: 'mss', definition: 'Maximum segment size of a TCP segment payload.' },
  ] };
  const errors = run(domain([topic('a')], [], { glossary: g })).errors;
  assert.ok(has(errors, /unknown topic "zzz"/));
  assert.ok(has(errors, /duplicates glossary entry/));
});

test('transitions: ids are stable and review states are protected', () => {
  const prev = new Map([['t', { topics: [topic('a'), topic('b', { status: 'draft' })] }]]);
  const removed = domain([topic('a')]);
  assert.ok(has(validateTransitions([removed], prev).errors, /topic id "b" was removed/));
  const retired = domain([topic('a')], [], { curriculum: { retired: [{ id: 'b', reason: 'merged into a' }] } });
  assert.deepEqual(validateTransitions([retired], prev).errors, []);
  assert.ok(has(validateTransitions([retired], prev, { actor: 'automation' }).errors, /may not retire/));

  const promoted = domain([topic('a'), topic('b', { status: 'reviewed' })]);
  assert.deepEqual(validateTransitions([promoted], prev).errors, []);
  assert.ok(has(validateTransitions([promoted], prev, { actor: 'automation' }).errors, /automation may not change status draft -> reviewed/));
  const skipped = domain([topic('a', { status: 'published' }), topic('b', { status: 'draft' })]);
  assert.ok(has(validateTransitions([skipped], prev).errors, /skips a step/));
  const drafted = domain([topic('a', { status: 'draft' }), topic('b', { status: 'draft' })]);
  assert.deepEqual(validateTransitions([drafted], prev, { actor: 'automation' }).errors, []);
});

test('transitions: new topics must be justified', () => {
  const prev = new Map([['t', { topics: [topic('a')] }]]);
  assert.ok(has(validateTransitions([domain([topic('a'), topic('n')])], prev).errors, /new topic needs "added"/));
  const ok = domain([topic('a'), topic('n', { added: '2026-02-01', justification: 'Fills the gap between a and nothing; needed now because a depends on it.' })]);
  assert.deepEqual(validateTransitions([ok], prev).errors, []);
});

test('parsing helpers', () => {
  assert.deepEqual(parseFrontmatter('---\na: 1\n---\nbody\n'), { data: { a: 1 }, body: 'body\n' });
  assert.equal(parseFrontmatter('no frontmatter').data, null);
  assert.deepEqual(extractCitations('x [@a-1] `[@code]` y [@b]'), ['a-1', 'b']);
  assert.deepEqual(extractInternalLinks('[t](topic:tcp) [o](topic:other/dns#x) [g](glossary:mss)'), [
    { scheme: 'topic', domain: null, id: 'tcp' },
    { scheme: 'topic', domain: 'other', id: 'dns' },
    { scheme: 'glossary', domain: null, id: 'mss' },
  ]);
  assert.deepEqual(extractSections('## A\ntext\n```\n## not a heading\n```\n## B\n').map((s) => s.heading), ['A', 'B']);
});

test('documents: a guide without "The 80/20" is a warning, not an error', () => {
  const t = [topic('a', { status: 'draft' })];
  const r = run(domain(t, [doc('a', 'notes'), doc('a', 'guide')]));
  assert.deepEqual(r.errors, []);
  assert.ok(has(r.warnings, /missing recommended section "## The 80\/20"/));
});

test('reference anchors and verify_by are validated', () => {
  const t = topic('a', { expected_material: ['notes'], status: 'draft' });
  const run = (over) => validateDomains([domain([t], [doc('a', 'notes', { data: { domain: 't', topic: 'a', type: 'notes', title: 'Test doc', updated: '2026-01-02', references: [{ ...ref, ...over }] } })])]);
  const good = { quote: 'a verbatim fragment of the source text', supports: 'the claim this quote backs' };
  assert.deepEqual(run({ anchors: [good], volatility: 'fast', verify_by: '2026-07-01' }).errors, []);
  assert.ok(run({ anchors: [{ ...good, quote: 'too short' }] }).errors.some((e) => /anchor/.test(e)));
  assert.ok(run({ verify_by: '2026-01-02' }).errors.some((e) => /verify_by must be after/.test(e)));
  assert.ok(run({ volatility: 'fast' }).warnings.some((w) => /no verify_by/.test(w)));
  assert.ok(run({ volatility: 'bogus' }).errors.length > 0);
});

test('a core topic may not depend on a non-core prerequisite', () => {
  const a = topic('a');
  const b = topic('b', { prerequisites: ['a'] });
  assert.deepEqual(run(domain([{ ...a, core: true }, { ...b, core: true }])).errors, []);
  assert.ok(run(domain([a, { ...b, core: true }])).errors.some((e) => /core topic needs prerequisite "a"/.test(e)));
  assert.deepEqual(run(domain([{ ...a, core: true }, b])).errors, []);
});

test('practice questions must point at a real guide section and guide references', () => {
  const t = topic('a', { status: 'draft' });
  const q = { id: 'a-1', kind: 'diagnose', scenario: 'A service times out after exactly one minute under no load at all.', question: 'What is the most likely cause?', answer: 'An idle timeout on a device in the path closes the quiet connection.', section: 'How it works', refs: ['rfc1'] };
  const run = (qs, extra = {}) => {
    const d = domain([t], [doc('a', 'notes'), doc('a', 'guide')]);
    return validateDomains([{ ...d, questions: [{ file: 'domains/t/questions/a.yaml', topicDir: 'a', data: { topic: 'a', questions: qs, ...extra } }] }]);
  };
  assert.deepEqual(run([q]).errors, []);
  assert.ok(run([{ ...q, section: 'No such heading' }]).errors.some((e) => /not a heading/.test(e)));
  assert.ok(run([{ ...q, refs: ['nope'] }]).errors.some((e) => /not a reference/.test(e)));
  assert.ok(run([q, q]).errors.some((e) => /duplicate question id/.test(e)));
  assert.ok(run([{ ...q, id: 'b-1' }]).errors.some((e) => /must start with "a-"/.test(e)));
  assert.ok(run([{ ...q, answer: 'short' }]).errors.length > 0);
});

test('word budget: a document may raise its own budget, within a cap', () => {
  const t = [topic('a', { status: 'draft' })];
  const long = (n) => `${body(GUIDE)}\n${'word '.repeat(n)}`;
  const guide = (budget, n) => doc('a', 'guide', { body: long(n), data: { ...doc('a', 'guide').data, ...(budget ? { word_budget: budget } : {}) } });
  const over = (r) => r.warnings.some((m) => /exceeds the \d+-word budget/.test(m));
  assert.ok(over(run(domain(t, [doc('a', 'notes'), guide(0, 2300)]))), 'default budget applies');
  const raised = run(domain(t, [doc('a', 'notes'), guide(3200, 2300)]));
  assert.ok(!over(raised), 'override is honoured');
  assert.ok(over(run(domain(t, [doc('a', 'notes'), guide(3200, 3300)]))), 'still enforced at the raised value');
  assert.ok(run(domain(t, [doc('a', 'notes'), guide(3400, 100)])).errors.length > 0, 'above the cap is an error');
  assert.ok(has(run(domain(t, [doc('a', 'notes'), guide(2200, 100)])).warnings, /not above the default/), 'no-op override is flagged');
});

test('anchor gate: a claim-bearing reference needs an anchor unless it is in the baseline', () => {
  const t = [topic('a', { status: 'draft' })];
  const claimBody = (cite) => `${body(GUIDE)}\nThe sender MUST wait 30 seconds before retrying ${cite}\n`;
  const withRef = (over, text) => domain(t, [doc('a', 'notes'), doc('a', 'guide', { body: text, data: { ...doc('a', 'guide').data, references: [{ ...ref, ...over }] } })]);
  const anchor = { quote: 'the sender MUST wait thirty seconds', supports: 'retry wait is 30 s' };
  const gate = (d, baseline = []) => validateDomains([d], { anchorBaseline: baseline });
  const file = 'domains/t/topics/a/guide.md';
  assert.ok(has(gate(withRef({}, claimBody('[@rfc1].'))).errors, /reference "rfc1" is cited next to numeric or must\/should claims but has no anchors/), 'unanchored claim fails');
  assert.deepEqual(gate(withRef({ anchors: [anchor] }, claimBody('[@rfc1].'))).errors, [], 'anchored reference passes');
  assert.deepEqual(gate(withRef({}, claimBody('[@rfc1].')), [{ file, ref: 'rfc1', reason: 'legacy' }]).errors, [], 'baseline entry is tolerated');
  assert.deepEqual(validateDomains([withRef({}, claimBody('[@rfc1].'))]).errors, [], 'gate is off without a baseline');
  assert.ok(has(gate(withRef({ anchors: [anchor] }, claimBody('[@rfc1].')), [{ file, ref: 'rfc1', reason: 'legacy' }]).warnings, /baseline entry for "rfc1" is stale/), 'anchored entry is flagged stale');
  const plain = `${body(GUIDE)}\nIt is a protocol used on many networks [@rfc1].\n`;
  assert.deepEqual(gate(withRef({}, plain)).errors, [], 'plain citation without a number or modal needs no anchor');
});
