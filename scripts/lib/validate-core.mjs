// Pure validation logic. Takes loaded domains, returns { errors, warnings }.
// Kept free of process/CLI concerns so it can be unit-tested and reused by research scripts.
import fs from 'node:fs';
import path from 'node:path';
import Ajv from 'ajv';
import { anchorProblems, claimCitations, modalDrift } from './anchors.mjs';
import {
  ROOT, REQUIRED_SECTIONS, RECOMMENDED_SECTIONS, SECTION_ALIASES, CITED_SECTIONS, WORD_BUDGET, WORD_BUDGET_CAP, STATUS,
  extractSections, extractCitations, extractInternalLinks, wordCount, statusRank, stripCode,
} from './content.mjs';

const SCHEMA_DIR = path.join(ROOT, 'schemas');

function buildAjv() {
  const ajv = new Ajv({ allErrors: true, strict: false });
  for (const f of fs.readdirSync(SCHEMA_DIR)) {
    if (f.endsWith('.schema.json')) ajv.addSchema(JSON.parse(fs.readFileSync(path.join(SCHEMA_DIR, f), 'utf8')), f);
  }
  return ajv;
}

// These collide with frontend routes under /<domain>/.
const RESERVED_TOPIC_IDS = ['glossary', 'case-studies'];

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// The anchor gate's ratchet: documents whose references were already unanchored when the gate was
// introduced. Human-maintained (automation may not change it); entries only ever get removed.
export function loadAnchorBaseline() {
  const f = path.join(ROOT, 'research', 'anchor-baseline.json');
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')).entries : [];
}

// `anchorBaseline` (array of {file, ref, reason}) switches the anchor gate on. Without it the gate is off.
export function validateDomains(domains, { registry, anchorBaseline } = {}) {
  const errors = [];
  const warnings = [];
  // Machine-readable twin of `warnings` (same order): consumers such as the candidate selector
  // branch on `code`, never on message text.
  const structured = [];
  const err = (where, msg) => errors.push(`${where}: ${msg}`);
  const warn = (where, msg, code = 'other') => { warnings.push(`${where}: ${msg}`); structured.push({ file: where, code, message: msg }); };
  const ajv = buildAjv();
  const schemaCheck = (schema, data, where) => {
    const validate = ajv.getSchema(schema);
    if (!validate(data)) {
      for (const e of validate.errors) err(where, `schema: ${e.instancePath || '/'} ${e.message}${e.params?.allowedValues ? ` (${e.params.allowedValues.join(', ')})` : ''}`);
      return false;
    }
    return true;
  };

  if (registry) schemaCheck('registry.schema.json', registry, 'domains/registry.yaml');
  // Link targets of every domain, so cross-domain links resolve too.
  const targets = new Map(
    domains.map((d) => [
      d.id,
      {
        topic: new Set((Array.isArray(d.topics) ? d.topics : []).map((t) => t?.id)),
        glossary: new Set((Array.isArray(d.glossary?.terms) ? d.glossary.terms : []).map((g) => g?.id)),
        case: new Set(d.caseStudies.map((c) => c.slug)),
      },
    ]),
  );

  for (const d of domains) {
    const base = `domains/${d.id}`;
    const metaOk = schemaCheck('domain.schema.json', d.meta, `${base}/domain.yaml`);
    const curriculumOk = schemaCheck('curriculum.schema.json', d.curriculum, `${base}/curriculum.yaml`);
    const glossaryOk = schemaCheck('glossary.schema.json', d.glossary, `${base}/glossary.yaml`);
    if (d.meta?.id !== d.id) err(`${base}/domain.yaml`, `id "${d.meta?.id}" does not match directory "${d.id}"`);
    // Later checks assume well-formed shapes; stop at the schema errors for this domain.
    if (!metaOk || !curriculumOk || !glossaryOk) continue;

    const where = `${base}/curriculum.yaml`;
    const tracks = new Set((d.meta?.tracks ?? []).map((t) => t.id));
    const byId = new Map();
    const position = new Map();
    d.topics.forEach((t, i) => {
      if (byId.has(t.id)) err(where, `duplicate topic id "${t.id}"`);
      if (RESERVED_TOPIC_IDS.includes(t.id)) err(where, `topic id "${t.id}" is reserved (it is a site route)`);
      byId.set(t.id, t);
      position.set(t.id, i);
    });
    const retired = new Set((d.curriculum.retired ?? []).map((r) => r.id));
    for (const id of retired) if (byId.has(id)) err(where, `topic id "${id}" is retired and must not be reused`);

    // Duplicate topics: same normalized title.
    const titles = new Map();
    for (const t of d.topics) {
      const k = norm(t.title);
      if (titles.has(k)) err(where, `topics "${titles.get(k)}" and "${t.id}" have the same title`);
      titles.set(k, t.id);
    }

    const docsByTopic = new Map();
    for (const doc of d.documents) {
      if (!docsByTopic.has(doc.topicDir)) docsByTopic.set(doc.topicDir, new Map());
      docsByTopic.get(doc.topicDir).set(doc.type, doc);
    }
    const caseTopics = new Set(d.caseStudies.flatMap((c) => c.data?.topics ?? []));

    for (const t of d.topics) {
      const tw = `${where} [${t.id}]`;
      if (!tracks.has(t.track)) err(tw, `unknown track "${t.track}"`);
      for (const p of t.prerequisites) {
        if (p === t.id) err(tw, 'topic lists itself as prerequisite');
        else if (!byId.has(p)) err(tw, `unknown prerequisite "${p}"`);
        else if (position.get(p) > position.get(t.id)) err(tw, `prerequisite "${p}" appears later in the learning order; list order must respect prerequisites`);
        if (t.core && byId.has(p) && !byId.get(p).core) err(tw, `core topic needs prerequisite "${p}", which is not core; add it to the core path or drop the prerequisite`);
      }
      for (const r of t.related) {
        if (r === t.id) err(tw, 'topic lists itself as related');
        else if (!byId.has(r)) err(tw, `unknown related topic "${r}"`);
        else if (t.prerequisites.includes(r)) warn(tw, `"${r}" is both prerequisite and related; keep it only as prerequisite`);
      }
      // Content maturity must agree with what exists on disk.
      const docs = docsByTopic.get(t.id) ?? new Map();
      const rank = statusRank(t.status);
      if (rank < statusRank('draft') && docs.size > 0) {
        err(tw, `status is "${t.status}" but documents exist (${[...docs.keys()].join(', ')}); set status to "draft" or remove them`);
      }
      if (rank >= statusRank('draft')) {
        for (const need of ['notes', 'guide']) {
          if (t.expected_material.includes(need) && !docs.has(need)) err(tw, `status "${t.status}" requires ${need}.md`);
        }
        if (docs.size === 0) err(tw, `status "${t.status}" but no documents exist`);
      }
      if (rank >= statusRank('reviewed') && !t.review) err(tw, `status "${t.status}" requires a human "review" record (by, date)`);
      for (const type of docs.keys()) {
        if (!t.expected_material.includes(type)) warn(tw, `${type}.md exists but "${type}" is not in expected_material`);
      }
      if (rank >= statusRank('published')) {
        if (t.expected_material.includes('deep-dive') && !docs.has('deep-dive')) warn(tw, 'published but expected deep-dive is missing');
        if (t.expected_material.includes('case-study') && !caseTopics.has(t.id)) warn(tw, 'published but no case study references this topic');
      }
    }

    // Prerequisite cycles (defensive: ordering rule already prevents them when it passes).
    const state = new Map();
    const visit = (id, trail) => {
      if (state.get(id) === 2) return;
      if (state.get(id) === 1) return err(where, `prerequisite cycle: ${[...trail, id].join(' -> ')}`);
      state.set(id, 1);
      for (const p of byId.get(id)?.prerequisites ?? []) if (byId.has(p)) visit(p, [...trail, id]);
      state.set(id, 2);
    };
    for (const t of d.topics) visit(t.id, []);

    const glossaryIds = new Set();
    const glossaryTerms = new Map();
    for (const g of d.glossary?.terms ?? []) {
      const gw = `${base}/glossary.yaml [${g.id}]`;
      if (glossaryIds.has(g.id)) err(gw, 'duplicate glossary id');
      glossaryIds.add(g.id);
      for (const name of [g.term, ...(g.aka ?? [])]) {
        const k = norm(name);
        if (glossaryTerms.has(k) && glossaryTerms.get(k) !== g.id) err(gw, `term "${name}" duplicates glossary entry "${glossaryTerms.get(k)}"`);
        glossaryTerms.set(k, g.id);
      }
      for (const tid of g.topics ?? []) if (!byId.has(tid)) err(gw, `unknown topic "${tid}"`);
    }

    const checkBody = (doc, type) => {
      const dw = doc.file;
      const sections = extractSections(doc.body);
      const headings = sections.map((s) => s.heading);
      let cursor = -1;
      for (const required of REQUIRED_SECTIONS[type]) {
        const accepted = [required, ...(SECTION_ALIASES[required] ?? [])];
        const idx = headings.findIndex((h) => accepted.includes(h));
        if (idx === -1) err(dw, `missing required section "## ${required}"`);
        else if (idx < cursor) err(dw, `section "## ${required}" is out of order`);
        else cursor = idx;
      }
      for (const rec of RECOMMENDED_SECTIONS[type] ?? []) if (!headings.includes(rec)) warn(dw, `missing recommended section "## ${rec}" (the few things to learn first, and what to defer)`, 'missing-section');
      const dupes = headings.filter((h, i) => headings.indexOf(h) !== i);
      for (const h of new Set(dupes)) err(dw, `duplicate section "## ${h}"`);
      for (const s of sections) {
        if (s.text.trim().length < 40) err(dw, `section "## ${s.heading}" is empty or a stub`);
        if (CITED_SECTIONS[type].includes(s.heading) && extractCitations(s.text).length === 0) {
          warn(dw, `section "## ${s.heading}" makes technical claims but has no citation`, 'uncited-section');
        }
      }
      if (/^#\s/m.test(doc.body.replace(/^(```|~~~)[\s\S]*?^\1\s*$/gm, ''))) err(dw, 'do not use an H1 in the body; the title comes from frontmatter');

      // Bodies are rendered to HTML as written, so raw HTML and script-capable link targets are rejected.
      // Angle brackets belong in code spans or fences; autolinks (<https://...>) are allowed.
      const prose = stripCode(doc.body);
      const tags = prose.match(/<\/?[a-zA-Z!?][^>\n]*>/g)?.filter((t) => !/^<https:\/\/[^\s>]+>$/.test(t)) ?? [];
      if (tags.length) err(dw, `raw HTML is not allowed in document bodies (${[...new Set(tags)].slice(0, 3).join(' ')}); put literal angle brackets in code`);
      for (const m of prose.matchAll(/\]\(\s*<?([a-zA-Z][a-zA-Z0-9+.-]*):/g)) {
        if (!['https', 'topic', 'glossary', 'case', 'mailto'].includes(m[1].toLowerCase())) err(dw, `link scheme "${m[1]}:" is not allowed`);
      }
      if (/^\s*\[[^\]]+\]:\s*\S/m.test(prose)) err(dw, 'reference-style link definitions are not allowed; use inline links');

      const refs = doc.data.references ?? [];
      const refIds = new Set();
      const refUrls = new Set();
      for (const r of refs) {
        if (refIds.has(r.id)) err(dw, `duplicate reference id "${r.id}"`);
        if (refUrls.has(r.url)) err(dw, `duplicate reference url ${r.url}`);
        refIds.add(r.id);
        refUrls.add(r.url);
        if (r.published && r.accessed && String(r.published).slice(0, 10) > r.accessed) err(dw, `reference "${r.id}" published after it was accessed`);
        if (r.verify_by && r.accessed && String(r.verify_by).slice(0, 10) <= r.accessed) err(dw, `reference "${r.id}" verify_by must be after it was accessed`);
        if (r.volatility === 'fast' && !r.verify_by) warn(dw, `reference "${r.id}" is volatility: fast but has no verify_by date`);
        for (const a of r.anchors ?? []) for (const p of anchorProblems(a)) err(dw, `reference "${r.id}" anchor: ${p}`);
      }
      const cited = new Set(extractCitations(doc.body));
      for (const c of cited) if (!refIds.has(c)) err(dw, `citation [@${c}] has no matching reference`);
      for (const id of refIds) if (!cited.has(id)) err(dw, `reference "${id}" is never cited; cite it or remove it`);
      if (cited.size === 0) err(dw, 'document has no citations');

      for (const link of extractInternalLinks(doc.body)) {
        if (link.malformed) { err(dw, `malformed internal link "${link.raw}"; expected <scheme>:[<domain>/]<id>`); continue; }
        const target = targets.get(link.domain ?? d.id);
        if (!target) { err(dw, `link to unknown domain "${link.domain}"`); continue; }
        if (!target[link.scheme].has(link.id)) err(dw, `broken internal link ${link.scheme}:${link.domain ? link.domain + '/' : ''}${link.id}`);
      }
      if (anchorBaseline) {
        const claims = claimCitations(doc.body);
        const anchored = new Set((doc.data?.references ?? []).filter((r) => (r.anchors ?? []).length).map((r) => r.id));
        for (const [id, examples] of claims) {
          if (anchored.has(id) || !refIds.has(id)) continue;
          if (anchorBaseline.some((b) => b.file === dw && b.ref === id)) continue;
          err(dw, `reference "${id}" is cited next to numeric or must/should claims but has no anchors (e.g. "${examples[0]}"); add an anchor: a verbatim quote from the source for each number, default or must/should claim`);
        }
        for (const b of anchorBaseline) {
          if (b.file !== dw) continue;
          if (anchored.has(b.ref) || !claims.has(b.ref)) warn(dw, `anchor baseline entry for "${b.ref}" is stale (the reference is anchored or no longer cited next to a claim); remove it from research/anchor-baseline.json`, 'stale-anchor-baseline');
        }
      }
      for (const h of modalDrift(doc.body, doc.data?.references ?? [])) {
        warn(dw, `"${h.keyword}" is written in capitals next to ${h.refs.map((r) => '[@' + r + ']').join(' ')} but no anchor quote of those references contains it; check the strength against the source (e.g. "${h.sentence}")`, 'modal-drift');
      }
      const words = wordCount(doc.body);
      let budget = WORD_BUDGET[type];
      const override = doc.data?.word_budget;
      if (override !== undefined) {
        const cap = WORD_BUDGET_CAP[type];
        if (override <= budget) warn(dw, `word_budget ${override} is not above the default ${budget}; remove it`);
        else if (override > cap) err(dw, `word_budget ${override} exceeds the ${cap}-word cap for ${type}`);
        else budget = override;
      }
      if (words > budget) warn(dw, `${words} words exceeds the ${budget}-word budget for ${type}; tighten or split`, 'over-budget');
    };

    for (const f of d.strayFiles) err(f, 'unexpected file in topics/; allowed: notes.md, guide.md, lab.md, deep-dive.md');
    for (const doc of d.documents) {
      if (!byId.has(doc.topicDir)) { err(doc.file, `directory "${doc.topicDir}" is not a topic id in the curriculum`); continue; }
      if (!doc.data) { err(doc.file, 'missing YAML frontmatter'); continue; }
      if (!schemaCheck('document.schema.json', doc.data, doc.file)) continue;
      if (doc.data.domain !== d.id) err(doc.file, `frontmatter domain "${doc.data.domain}" != "${d.id}"`);
      if (doc.data.topic !== doc.topicDir) err(doc.file, `frontmatter topic "${doc.data.topic}" != directory "${doc.topicDir}"`);
      if (doc.data.type !== doc.type) err(doc.file, `frontmatter type "${doc.data.type}" != file name "${doc.type}.md"`);
      checkBody(doc, doc.type);
    }
    for (const cs of d.caseStudies) {
      if (!cs.data) { err(cs.file, 'missing YAML frontmatter'); continue; }
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(cs.slug)) err(cs.file, 'file name must be a kebab-case slug');
      if (!schemaCheck('case-study.schema.json', cs.data, cs.file)) continue;
      if (cs.data.domain !== d.id) err(cs.file, `frontmatter domain "${cs.data.domain}" != "${d.id}"`);
      for (const tid of cs.data.topics) if (!byId.has(tid)) err(cs.file, `unknown topic "${tid}"`);
      checkBody(cs, 'case-study');
    }

    // Practice questions: structure, plus every question must point at a real guide section and real references.
    const questionIds = new Set();
    for (const qf of d.questions ?? []) {
      if (!schemaCheck('questions.schema.json', qf.data, qf.file)) continue;
      if (qf.data.topic !== qf.topicDir) err(qf.file, `topic "${qf.data.topic}" != file name "${qf.topicDir}.yaml"`);
      if (!byId.has(qf.data.topic)) { err(qf.file, `unknown topic "${qf.data.topic}"`); continue; }
      const guide = d.documents.find((x) => x.topicDir === qf.data.topic && x.type === 'guide');
      if (!guide) { err(qf.file, 'questions need a guide.md to anchor to'); continue; }
      const headings = new Set(extractSections(guide.body).map((s) => s.heading));
      const refIds = new Set((guide.data?.references ?? []).map((r) => r.id));
      for (const q of qf.data.questions) {
        const qw = `${qf.file} [${q.id}]`;
        if (questionIds.has(q.id)) err(qw, 'duplicate question id');
        questionIds.add(q.id);
        if (!q.id.startsWith(`${qf.data.topic}-`)) err(qw, `id must start with "${qf.data.topic}-"`);
        if (!headings.has(q.section)) err(qw, `section "${q.section}" is not a heading in ${guide.file}`);
        for (const r of q.refs) if (!refIds.has(r)) err(qw, `ref "${r}" is not a reference of ${guide.file}`);
        if (q.answer.includes(q.question)) warn(qw, 'answer repeats the question text');
      }
    }

    // Same source cited under different metadata across documents is a sign of sloppy attribution.
    const urlTitles = new Map();
    for (const doc of [...d.documents, ...d.caseStudies]) {
      for (const r of doc.data?.references ?? []) {
        if (!r?.url) continue;
        const seen = urlTitles.get(r.url);
        if (seen && seen.title !== r.title) warn(doc.file, `reference ${r.url} is titled "${r.title}" here but "${seen.title}" in ${seen.file}`);
        else if (!seen) urlTitles.set(r.url, { title: r.title, file: doc.file });
      }
    }
  }
  return { errors, warnings, structured };
}

// Compare the curriculum against a previous version (parsed YAML per domain id).
// actor "automation" may never grant or revoke reviewed/published.
export function validateTransitions(domains, previousById, { actor = 'human' } = {}) {
  const errors = [];
  for (const d of domains) {
    const prev = previousById.get(d.id);
    const baseline = !Array.isArray(prev?.topics) || prev.topics.length === 0;
    if (baseline && actor === 'automation' && Array.isArray(d.topics)) {
      // A baseline needs no per-topic justification, but automation still may not grant review states.
      for (const t of d.topics) {
        if (statusRank(t?.status) >= statusRank('reviewed') || t?.review) errors.push(`domains/${d.id}/curriculum.yaml [${t?.id}]: automation may not add a topic as reviewed or with a review record`);
      }
    }
    // An empty or missing previous curriculum means this run establishes the baseline: nothing to compare.
    if (baseline || !Array.isArray(d.topics)) continue;
    const where = `domains/${d.id}/curriculum.yaml`;
    const now = new Map(d.topics.map((t) => [t.id, t]));
    const retired = new Set((d.curriculum?.retired ?? []).map((r) => r.id));
    const prevIds = new Set(prev.topics.map((t) => t.id));
    for (const old of prev.topics) {
      const cur = now.get(old.id);
      if (!cur) {
        if (!retired.has(old.id)) errors.push(`${where}: topic id "${old.id}" was removed; ids are stable. Add it to "retired" with a reason if removal is intended`);
        else if (actor === 'automation') errors.push(`${where}: automation may not retire topic "${old.id}"`);
        continue;
      }
      if (actor === 'automation' && JSON.stringify(old.review ?? null) !== JSON.stringify(cur.review ?? null)) {
        errors.push(`${where} [${cur.id}]: automation may not add or change a review record`);
      }
      if (old.status === cur.status) continue;
      const from = STATUS.indexOf(old.status);
      const to = STATUS.indexOf(cur.status);
      const reviewedRank = STATUS.indexOf('reviewed');
      if (actor === 'automation' && (to >= reviewedRank || from >= reviewedRank)) {
        errors.push(`${where} [${cur.id}]: automation may not change status ${old.status} -> ${cur.status}; reviewed/published are human decisions`);
      } else if (to >= reviewedRank && to - from > 1) {
        errors.push(`${where} [${cur.id}]: status ${old.status} -> ${cur.status} skips a step; draft -> reviewed -> published`);
      }
    }
    for (const t of d.topics) {
      if (prevIds.has(t.id)) continue;
      if (!t.justification || !t.added) errors.push(`${where} [${t.id}]: new topic needs "added" (date) and "justification" (gap filled, why existing topics do not cover it, why now)`);
      if (actor === 'automation' && (statusRank(t.status) >= statusRank('reviewed') || t.review)) errors.push(`${where} [${t.id}]: automation may not add a topic as reviewed or with a review record`);
    }
  }
  return { errors };
}
