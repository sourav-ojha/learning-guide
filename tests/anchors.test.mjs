import { test } from 'node:test';
import assert from 'node:assert/strict';
import { htmlToText, normalize, quoteFound, anchorProblems, staleReferences, modalDrift } from '../scripts/lib/anchors.mjs';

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

import { claimCoverage, overlap } from '../scripts/lib/anchors.mjs';

test('claimCoverage: a sentence is covered when an anchor on a cited reference backs it', () => {
  const refs = [{ id: 'a', anchors: [{ quote: 'q'.repeat(20), supports: 'Default retransmission timeout is 1 second' }] }, { id: 'b' }];
  const body = 'The default retransmission timeout is 1 second [@a]. A client must retry after 30 seconds [@b].';
  const c = claimCoverage(body, refs);
  assert.equal(c.total, 2);
  assert.equal(c.covered, 1);
  assert.deepEqual(c.uncovered[0].refs, ['b']);
});

test('claimCoverage: code and uncited sentences are ignored; overlap handles empty supports', () => {
  const c = claimCoverage('```\nmust 5 seconds [@a]\n```\nPlain text with no citation must be ignored.', [{ id: 'a' }]);
  assert.equal(c.total, 0);
  assert.equal(overlap('anything', ''), 0);
});

test('claimCoverage: inline code words count for matching and a table row is one unit', () => {
  const refs = [{ id: 'k', anchors: [{ quote: 'q'.repeat(20), supports: 'ip_forward is 0 by default on Linux' }] }];
  const row = '| Linux router does not forward | `ip_forward` is 0 by default [@k] |';
  const c = claimCoverage(row, refs);
  assert.equal(c.total, 1);
  assert.equal(c.covered, 1);
});

test('modalDrift flags a capitalised keyword missing from the cited anchors', () => {
  const refs = [{ id: 'rfc', anchors: [{ quote: 'a server SHOULD allow at least 100 streams', supports: 'x' }] }, { id: 'bare' }];
  assert.deepEqual(modalDrift('Servers SHOULD allow 100 streams [@rfc].', refs), []);
  const hit = modalDrift('Servers MUST allow 100 streams [@rfc].', refs);
  assert.equal(hit.length, 1);
  assert.equal(hit[0].keyword, 'MUST');
  // MUST NOT is not backed by a bare MUST quote, and unanchored references are ignored
  assert.equal(modalDrift('Clients MUST NOT retry [@rfc].', [{ id: 'rfc', anchors: [{ quote: 'clients MUST retry once', supports: 'x' }] }]).length, 1);
  assert.deepEqual(modalDrift('Clients MUST retry [@bare].', refs), []);
  assert.deepEqual(modalDrift('Lowercase must and should are not checked [@rfc].', refs), []);
});
