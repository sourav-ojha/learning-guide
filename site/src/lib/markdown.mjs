// Turns the guide's portable Markdown syntax into plain Markdown/HTML before rendering:
//   [@ref-id]            -> numbered superscript link to the reference list
//   (topic:<id>)         -> topic URL        (glossary:<id>) -> glossary anchor        (case:<slug>) -> case study URL
// Fenced and inline code are left untouched.

const FENCE = /^(```|~~~)[^\n]*\n[\s\S]*?^\1[ \t]*$/gm;
const INLINE = /`[^`\n]*`/g;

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
      .replace(/(\s*)((?:\[@[a-z0-9-]+\])+)/g, (_, _space, group) => {
        const links = [...group.matchAll(/\[@([a-z0-9-]+)\]/g)].map(([, id]) =>
          number.has(id) ? `<a href="#ref-${id}" aria-label="Reference ${number.get(id)}">${number.get(id)}</a>` : `<span class="cite-missing">?${id}</span>`,
        );
        // No space before the marker: it attaches to the claim it supports.
        return `<sup class="cite">${links.join('<span aria-hidden="true">,</span>')}</sup>`;
      })
      .replace(/\]\((topic|glossary|case):(?:([a-z0-9-]+)\/)?([a-z0-9-]+)(#[^)\s]*)?\)/g, (_, scheme, d, id, hash) => {
        const href = internalHref(scheme, d ?? domain, id, base);
        return `](${scheme === 'glossary' ? href : href + (hash ?? '')})`;
      });
  return outsideCode(body, FENCE, (chunk) => outsideCode(chunk, INLINE, transform));
}
