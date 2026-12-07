// Deterministic helpers for claim anchors: a short verbatim quote copied from a reference that
// supports a specific claim. The check is mechanical: does the quote still appear in the page?
// It cannot judge whether the quote supports the claim; that stays a human/reviewer decision.

import { stripCode } from './content.mjs';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '-', mdash: '-', hellip: '...', rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"' };

export function htmlToText(html) {
  return String(html)
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? ' ');
}

// Lowercase, fold typographic quotes and dashes, drop zero-width and soft-hyphen characters, collapse whitespace.
export function normalize(text) {
  return String(text)
    .normalize('NFKC')
    .replace(/[​-‍­﻿]/g, '')
    .replace(/[‘’‚′]/g, "'")
    .replace(/[“”„″]/g, '"')
    .replace(/[‐-―−]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function quoteFound(pageText, quote) {
  const q = normalize(quote);
  return q.length > 0 && normalize(pageText).includes(q);
}

export const MAX_ANCHOR_WORDS = 30;
export const MIN_ANCHOR_CHARS = 20;

// Structural problems with one anchor, as strings (empty array = fine).
export function anchorProblems(a) {
  const out = [];
  if (!a || typeof a.quote !== 'string' || typeof a.supports !== 'string') return ['anchor needs string "quote" and "supports"'];
  const q = a.quote.trim();
  if (q.length < MIN_ANCHOR_CHARS) out.push(`quote shorter than ${MIN_ANCHOR_CHARS} characters is too weak to prove anything`);
  if (q.split(/\s+/).length > MAX_ANCHOR_WORDS) out.push(`quote longer than ${MAX_ANCHOR_WORDS} words; quote only the sentence fragment that carries the claim`);
  if (a.supports.trim().length < 8) out.push('"supports" must state the claim the quote backs');
  return out;
}

// Documents with a verify_by date in the past (or on/before `today`, YYYY-MM-DD).
export function staleReferences(domains, today) {
  const out = [];
  for (const d of domains) {
    for (const doc of [...d.documents, ...d.caseStudies]) {
      for (const r of doc.data?.references ?? []) {
        if (r.verify_by && String(r.verify_by).slice(0, 10) <= today) out.push({ file: doc.file, id: r.id, verify_by: String(r.verify_by).slice(0, 10), volatility: r.volatility ?? null });
      }
    }
  }
  return out;
}

// ---- Anchor gate: which references carry numeric or must/should claims -------------------------------
// A reference that is cited next to a number with a unit, a limit, a default or must/should/never wording
// is carrying a claim that can drift or be overstated, so it needs at least one anchor. The check is
// per reference, not per sentence (an anchor does not record which sentence it backs), and it is a
// heuristic: it proves a reference is anchored, not that every claim next to it is.
export const NUMERIC_CLAIM_RE = /\b\d[\d,.]*\s?(?:ms|s|sec|seconds?|minutes?|mins?|hours?|days?|bytes?|[KMG]i?B|bits?|%|x|packets?|segments?|connections?|requests?|datagrams?|hosts?|entries|streams?|MSS|MTU)\b|\b\d{1,3}(?:,\d{3})+\b|\bports? \d+\b|\b\d+\/\d+\b/i;
export const MODAL_CLAIM_RE = /\b(?:must(?: not)?|should(?: not)?|shall|never|required|requires?|defaults?|at most|at least|no more than|up to|MUST|SHOULD)\b/;

// Map of reference id -> up to 3 example sentences, for every [@id] cited in a sentence that makes a
// numeric or modal claim. Code blocks and inline code are ignored (see stripCode).
export function claimCitations(body) {
  const out = new Map();
  for (const line of stripCode(body).split('\n')) {
    for (const unit of line.split(/(?<=[.;:!?])\s+(?=[A-Z`*|(])/)) {
      const ids = [...unit.matchAll(/\[@([a-z0-9-]+)\]/g)].map((m) => m[1]);
      if (!ids.length || !(NUMERIC_CLAIM_RE.test(unit) || MODAL_CLAIM_RE.test(unit))) continue;
      for (const id of ids) {
        if (!out.has(id)) out.set(id, []);
        const ex = out.get(id);
        if (ex.length < 3) ex.push(unit.replace(/\s+/g, ' ').trim().slice(0, 110));
      }
    }
  }
  return out;
}

// ---- Claim coverage (report only) --------------------------------------------------------------------
// For every risky sentence (see claimCitations), is there an anchor on a cited reference whose
// `supports` line shares most of its content words with the sentence? This is a hint, not a proof:
// a paraphrase can miss and an unrelated overlap can match. See docs/design-sentence-anchors.md.
const STOP = new Set('the a an of to in on is are and or for with by as at it its be this that from not no can may must should'.split(' '));
const tokens = (s) => new Set((String(s).toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((t) => !STOP.has(t)));

export function overlap(sentence, supports) {
  const st = tokens(supports);
  if (!st.size) return 0;
  const ut = tokens(sentence);
  let n = 0;
  for (const t of st) if (ut.has(t)) n++;
  return n / st.size;
}

// Returns {total, covered, uncovered: [{sentence, refs, best}]} for one document.
// Fenced blocks removed, inline code kept (backticks dropped) so its words still count for matching.
function keepInlineCode(body) {
  return String(body).replace(/^(```|~~~)[\s\S]*?^\1[^\n]*$/gm, '').replace(/`([^`\n]+)`/g, '$1');
}

export function claimCoverage(body, references, threshold = 0.5) {
  const byId = new Map((references ?? []).map((r) => [r.id, r]));
  const res = { total: 0, covered: 0, uncovered: [] };
  // Matching keeps the words inside inline code (`net.ipv4.ip_forward`, `-p 8080:80`) because the
  // anchor's supports line names them; only fenced blocks are dropped. A table row is one unit, since
  // its cells are not sentences and splitting them leaves a fragment with no subject.
  for (const line of keepInlineCode(body).split('\n')) {
    const units = line.trimStart().startsWith('|') ? [line] : line.split(/(?<=[.;:!?])\s+(?=[A-Z`*|(])/);
    for (const unit of units) {
      const ids = [...new Set([...unit.matchAll(/\[@([a-z0-9-]+)\]/g)].map((m) => m[1]))];
      if (!ids.length || !(NUMERIC_CLAIM_RE.test(unit) || MODAL_CLAIM_RE.test(unit))) continue;
      res.total++;
      let best = 0;
      for (const id of ids) for (const a of byId.get(id)?.anchors ?? []) best = Math.max(best, overlap(unit, a.supports));
      if (best >= threshold) res.covered++;
      else res.uncovered.push({ sentence: unit.replace(/\s+/g, ' ').trim(), refs: ids, best: Math.round(best * 100) / 100 });
    }
  }
  return res;
}

// ---- Modal strength (warning) ------------------------------------------------------------------------
// RFC 2119 keywords in capitals are used on purpose to say how strongly a specification binds. A sentence
// that writes MUST, SHOULD or MAY next to a citation should have the same keyword in a quote anchored on
// one of the references it cites; if the references have anchors and none contains it, the strength may
// have drifted (LESSONS L3). A hint, not a proof: the quote may be elsewhere or the keyword paraphrased.
const RFC_KEYWORD_RE = /\b(MUST NOT|MUST|SHOULD NOT|SHOULD|MAY|REQUIRED|RECOMMENDED)\b/g;

export function modalDrift(body, references) {
  const byId = new Map((references ?? []).map((r) => [r.id, r]));
  const out = [];
  for (const line of stripCode(body).split('\n')) {
    const units = line.trimStart().startsWith('|') ? [line] : line.split(/(?<=[.;:!?])\s+(?=[A-Z`*|(])/);
    for (const unit of units) {
      const words = [...new Set([...unit.matchAll(RFC_KEYWORD_RE)].map((m) => m[1]))];
      const ids = [...new Set([...unit.matchAll(/\[@([a-z0-9-]+)\]/g)].map((m) => m[1]))];
      if (!words.length || !ids.length) continue;
      const quotes = ids.flatMap((id) => (byId.get(id)?.anchors ?? []).map((a) => a.quote));
      if (!quotes.length) continue; // unanchored references are the anchor gate's business
      for (const w of words) {
        // MUST also matches inside MUST NOT, which is fine: a quote with MUST NOT backs a MUST NOT sentence;
        // the exact phrase is compared so MUST in the text is not backed by MUST NOT alone.
        const re = new RegExp(`\\b${w}\\b`, 'i');
        const stripped = (q) => q.replace(/\b(must|should) not\b/gi, '');
        const found = quotes.some((q) => (/NOT$/.test(w) ? re.test(q) : re.test(stripped(q))));
        if (!found) out.push({ keyword: w, refs: ids, sentence: unit.replace(/\s+/g, ' ').trim().slice(0, 140) });
      }
    }
  }
  return out;
}
