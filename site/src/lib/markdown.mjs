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

// Authoritative safety check, run on the HTML the Markdown engine actually produced, so it cannot disagree
// with the parser the way a source-level check can. Content is partly drafted by automation from web
// sources; anything outside this small vocabulary fails the build.
const SAFE_TAGS = new Set(['p', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'a', 'code', 'pre', 'span', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'strong', 'em', 'del', 'blockquote', 'hr', 'br', 'sup', 'sub']);
const SAFE_HREF = /^(https:\/\/|mailto:|#|\/(?!\/))/;

export function unsafeHtmlReasons(html) {
  const reasons = [];
  if (/<!--|<!\[|<\?/.test(html)) reasons.push('comment, CDATA or processing instruction');
  for (const m of html.matchAll(/<\/?([^\s>\/]*)([^>]*)>/g)) {
    const tag = m[1].toLowerCase();
    if (!SAFE_TAGS.has(tag)) { reasons.push(`<${m[1].slice(0, 20)}> is not allowed`); continue; }
    const attrs = m[2];
    if (/(^|[\s"'\/])on[a-z]+\s*=/i.test(attrs)) reasons.push(`event handler attribute on <${tag}>`);
    if (/(^|[\s"'\/])(src|srcset|action|formaction|srcdoc|xlink:href)\s*=/i.test(attrs)) reasons.push(`URL-loading attribute on <${tag}>`);
    for (const h of attrs.matchAll(/(?:^|[\s"'\/])href\s*=\s*("([^"]*)"|'([^']*)'|[^\s>]*)/gi)) {
      const value = (h[2] ?? h[3] ?? h[1]).replace(/&#x?[0-9a-f]+;?|&[a-z]+;?/gi, '\u0000').trim();
      if (!SAFE_HREF.test(value)) reasons.push(`link target not allowed: ${value.slice(0, 40)}`);
    }
    for (const st of attrs.matchAll(/(?:^|[\s"'\/])style\s*=\s*("([^"]*)"|'([^']*)')/gi)) {
      if (/url\s*\(|expression|@import|\\/i.test(st[2] ?? st[3])) reasons.push(`style attribute on <${tag}> loads or escapes`);
    }
  }
  return [...new Set(reasons)];
}
