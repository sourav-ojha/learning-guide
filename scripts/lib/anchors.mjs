// Deterministic helpers for claim anchors: a short verbatim quote copied from a reference that
// supports a specific claim. The check is mechanical: does the quote still appear in the page?
// It cannot judge whether the quote supports the claim; that stays a human/reviewer decision.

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
