// Turns the guide's portable Markdown syntax into plain Markdown/HTML before rendering:
//   [@ref-id]            -> numbered link to the reference list
//   (topic:<id>)         -> topic URL        (glossary:<id>) -> glossary anchor        (case:<slug>) -> case study URL
// Fenced and inline code are left untouched.

import { FENCE_RE as FENCE, INLINE_CODE_RE as INLINE, INTERNAL_TARGET_RE } from '../../../scripts/lib/content.mjs';

function outsideCode(text, pattern, fn) {
  let out = '';
  let last = 0;
  for (const m of text.matchAll(pattern)) {
    out += fn(text.slice(last, m.index)) + m[0];
    last = m.index + m[0].length;
  }
  return out + fn(text.slice(last));
}

export function internalHref(scheme, domain, id, base = '/') {
  if (scheme === 'topic') return `${base}${domain}/${id}/`;
  if (scheme === 'glossary') return `${base}${domain}/glossary/#${id}`;
  return `${base}${domain}/case-studies/${id}/`;
}

export function preprocess(body, { domain, references = [], base = '/' }) {
  const number = new Map(references.map((r, i) => [r.id, i + 1]));
  const transform = (text) =>
    text
      // Citations become ordinary Markdown links ([1](#ref-id)); CSS renders them as superscripts.
      // No raw HTML is generated. Spaces before a marker on the same line are absorbed so it attaches to
      // the claim; a marker at the start of a line, list item or paragraph leaves the structure intact.
      .replace(/^([ \t]*(?:[-*+>]|\d+[.)])[ \t]+)((?:\[@[a-z0-9-]+\])+)|(^|[^ \t\n])[ \t]*((?:\[@[a-z0-9-]+\])+)|((?:\[@[a-z0-9-]+\])+)/gm, (_, marker, afterMarker, before, attached, standalone) => {
        before = marker ?? before;
        const links = [...(afterMarker ?? attached ?? standalone).matchAll(/\[@([a-z0-9-]+)\]/g)].map(([, id]) => `[${number.get(id) ?? '?'}](#ref-${id} "Reference ${number.get(id) ?? id}")`);
        return `${before ?? ''}${links.join('')}`;
      })
      .replace(/\]\(((?:topic|glossary|case):[^)\s]*)\)/g, (whole, target) => {
        const t = INTERNAL_TARGET_RE.exec(target);
        if (!t) return whole; // the validator rejects malformed targets
        const href = internalHref(t[1], t[2] ?? domain, t[3], base);
        return `](${t[1] === 'glossary' ? href : href + (t[4] ?? '')})`;
      });
  return outsideCode(body, FENCE, (chunk) => outsideCode(chunk, INLINE, transform));
}

// Callouts: a blockquote whose first line is a marker such as `> [!TIP]` becomes a styled box. `[!EXPECTED]`
// becomes a collapsed <details> so a lab reader predicts before looking. This runs on the HTML the Markdown
// sanitizer returned, so the allowlist stays strict: the only markup added is the fixed wrapper below, and the
// marker must be one of the known names. Apply it to sanitized HTML only.
export const CALLOUTS = {
  KEY: 'Key idea', TIP: 'Tip', NOTE: 'Note', WARNING: 'Pitfall', PREDICT: 'Predict first', EXPECTED: 'Show the expected result',
};
export function callouts(html) {
  const stack = [];
  return html.replace(/<blockquote>\s*<p>\[!([A-Z]+)\][ \t]*(?:\n|<br>\s*)?|<blockquote>|<\/blockquote>/g, (m, kind) => {
    if (m === '</blockquote>') return stack.pop() ?? m;
    if (!kind || !CALLOUTS[kind]) {
      stack.push('</blockquote>');
      return m;
    }
    const k = kind.toLowerCase();
    if (kind === 'EXPECTED') {
      stack.push('</details>');
      return `<details class="expected"><summary>${CALLOUTS[kind]}</summary><p>`;
    }
    stack.push('</blockquote>');
    return `<blockquote class="callout callout-${k}"><p class="callout-title">${CALLOUTS[kind]}</p><p>`;
  }).replace(/<p>\s*<\/p>/g, '');
}

// Enforcement, not detection: every rendered document passes through a parser-based allowlist sanitizer
// (sanitize-html, built on htmlparser2). Content is partly drafted by automation from web sources, so
// whatever the Markdown engine emits, only this vocabulary reaches the page. Anything else is dropped.
const SHIKI_VALUE = [/^#[0-9a-fA-F]{3,8}$/, /^[a-z-]+$/];
export const SANITIZE_OPTIONS = {
  allowedTags: ['p', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'a', 'code', 'pre', 'span', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'strong', 'em', 'del', 'blockquote', 'hr', 'br', 'sup', 'sub'],
  disallowedTagsMode: 'discard',
  allowedAttributes: {
    a: ['href', 'title'],
    h2: ['id'], h3: ['id'], h4: ['id'], h5: ['id'], h6: ['id'],
    pre: ['class', 'style', 'tabindex', 'data-language'],
    code: ['class'],
    span: ['class', 'style'],
    th: ['style'], td: ['style'],
    ol: ['start'],
  },
  allowedSchemes: ['https', 'mailto'],
  allowedSchemesAppliedToAttributes: ['href'],
  allowProtocolRelative: false,
  allowedStyles: {
    '*': {
      '--shiki-light': SHIKI_VALUE, '--shiki-dark': SHIKI_VALUE, '--shiki-light-bg': SHIKI_VALUE, '--shiki-dark-bg': SHIKI_VALUE,
      '--shiki-light-font-style': SHIKI_VALUE, '--shiki-dark-font-style': SHIKI_VALUE, '--shiki-light-font-weight': SHIKI_VALUE, '--shiki-dark-font-weight': SHIKI_VALUE,
      '--shiki-light-text-decoration': SHIKI_VALUE, '--shiki-dark-text-decoration': SHIKI_VALUE,
      'text-align': [/^(left|right|center)$/],
      'overflow-x': [/^auto$/],
    },
  },
  allowedClasses: { pre: ['astro-code', /^[a-z0-9-]+$/], code: [/^language-[a-z0-9-]+$/], span: ['line'] },
};
