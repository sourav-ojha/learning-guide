import { test } from 'node:test';
import assert from 'node:assert/strict';
import { htmlToText, normalize, quoteFound, anchorProblems, staleReferences } from '../scripts/lib/anchors.mjs';

test('quoteFound ignores case, whitespace, tags, entities and typographic punctuation', () => {
  const page = htmlToText('<p>The  NAT gateway can support up to 55,000 simultaneous connections&nbsp;to each <b>unique</b> destination &mdash; per IP.</p><script>var x="hidden quote";</script>');
  assert.ok(quoteFound(page, 'support up to 55,000 simultaneous connections to each unique destination'));
  assert.ok(quoteFound(page, 'destination - per IP'));
  assert.ok(!quoteFound(page, 'hidden quote'));
});

test('quoteFound rejects altered numbers and empty quotes', () => {
  const page = 'Idle timeout is 350 seconds for TCP flows.';
  assert.ok(quoteFound(page, 'timeout is 350 seconds'));
  assert.ok(!quoteFound(page, 'timeout is 300 seconds'));
  assert.ok(!quoteFound(page, '   '));
});

test('normalize folds curly quotes', () => {
  assert.equal(normalize('It’s “done”'), 'it\'s "done"');
});

test('anchorProblems enforces length and fields', () => {
  assert.deepEqual(anchorProblems({ quote: 'x'.repeat(40), supports: 'NAT 55,000 limit is per destination' }), []);
  assert.ok(anchorProblems({ quote: 'short', supports: 'a long enough claim' }).length > 0);
  assert.ok(anchorProblems({ quote: Array(40).fill('word').join(' '), supports: 'a long enough claim' }).length > 0);
  assert.ok(anchorProblems({ quote: 'x'.repeat(40), supports: 'tiny' }).length > 0);
  assert.ok(anchorProblems({ quote: 5 }).length > 0);
});

test('staleReferences lists only references on or before today', () => {
  const domains = [{ documents: [{ file: 'a.md', data: { references: [{ id: 'x', verify_by: '2026-01-01', volatility: 'fast' }, { id: 'y', verify_by: '2027-01-01' }, { id: 'z' }] } }], caseStudies: [] }];
  assert.deepEqual(staleReferences(domains, '2026-06-01').map((s) => s.id), ['x']);
});
