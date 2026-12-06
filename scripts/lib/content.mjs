// Shared content model: the only code that knows the on-disk layout of domains/.
// Used by the validator, the research scripts and the Astro frontend.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

// Normally two levels above this file. When the module is bundled into the site build its own
// location is meaningless, so fall back to the working directory (builds run from the repo root).
const fromModule = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const ROOT = fs.existsSync(path.join(fromModule, 'domains', 'registry.yaml')) ? fromModule : process.cwd();
export const DOMAINS_DIR = path.join(ROOT, 'domains');

export const DIFFICULTY = ['basic', 'intermediate', 'advanced', 'expert'];
export const IMPORTANCE = ['essential', 'most-used', 'good-to-know', 'rare', 'specialized'];
export const STATUS = ['planned', 'researching', 'draft', 'reviewed', 'published'];
export const TIERS = ['foundation', 'practice', 'advanced', 'specialized'];
export const TOPIC_DOC_TYPES = ['notes', 'guide', 'lab', 'deep-dive'];

export const LABELS = {
  basic: 'Basic', intermediate: 'Intermediate', advanced: 'Advanced', expert: 'Expert',
  essential: 'Essential', 'most-used': 'Most used', 'good-to-know': 'Good to know', rare: 'Rare', specialized: 'Specialized',
  planned: 'Planned', researching: 'Researching', draft: 'Draft', reviewed: 'Reviewed', published: 'Published',
  foundation: 'Foundation', practice: 'Practical engineering',
  notes: 'Quick notes', guide: 'Learning guide', lab: 'Lab', 'deep-dive': 'Deep dive', 'case-study': 'Case study',
};
// "specialized" is both a tier and an importance value; tiers get their own label lookup.
export const TIER_LABELS = { foundation: 'Foundation', practice: 'Practical engineering', advanced: 'Advanced', specialized: 'Specialized' };

// Required H2 sections per document type. Order is enforced.
export const REQUIRED_SECTIONS = {
  notes: ['Core ideas', 'Key mechanisms', 'Facts worth remembering', 'Common misconceptions', 'Practical implications', 'Terminology'],
  guide: ['Why it matters', 'How it works', 'Practical examples', 'Failure modes', 'Trade-offs', 'Troubleshooting', 'Related topics'],
  lab: ['Goal', 'Setup', 'Steps', 'Clean up'],
  'deep-dive': ['Scope'],
  'case-study': ['Context', 'What happened', 'System behavior', 'Root cause', 'Resolution', 'Lessons from the source', 'Applying it'],
};
// Alternative heading accepted in place of a required one.
export const SECTION_ALIASES = { 'Root cause': ['Decision rationale'] };
// Sections that must carry at least one citation (warning when they do not).
export const CITED_SECTIONS = {
  notes: ['Key mechanisms', 'Facts worth remembering'],
  guide: ['How it works', 'Failure modes'],
  lab: [],
  'deep-dive': [],
  'case-study': ['What happened', 'Root cause', 'Decision rationale', 'Resolution'],
};
// Budgets follow the 80/20 rule: a guide is what you need to reason about production, not everything known.
export const WORD_BUDGET = { notes: 700, guide: 2200, lab: 1500, 'deep-dive': 3500, 'case-study': 1800 };
// Ceiling for a per-document `word_budget` frontmatter override (an exception, not a new default).
export const WORD_BUDGET_CAP = { notes: 900, guide: 3300, lab: 2200, 'deep-dive': 3500, 'case-study': 1800 };
// Sections every document of the type should have, reported as a warning (and picked up as an "improve"
// candidate by the research selector) rather than an error, so older documents stay valid while they are backfilled.
export const RECOMMENDED_SECTIONS = { notes: [], guide: ['The 80/20'], lab: [], 'deep-dive': [], 'case-study': [] };

export function readYaml(file) {
  try {
    return YAML.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw new Error(`${path.relative(ROOT, file)}: ${e.message}`);
  }
}

export function parseFrontmatter(text) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!m) return { data: null, body: text };
  return { data: YAML.parse(m[1]) ?? {}, body: m[2] };
}

// Strip fenced and inline code so headings, citations and links inside code are ignored.
// Fences may be indented (inside list items). An unclosed fence runs to the end of the document,
// as it does in Markdown. Indented (4-space) code blocks are not supported; use fences.
export const FENCE_RE = /^([ \t]*)(`{3,}|~{3,})[^\n]*\n(?:[\s\S]*?\n)?\1\2[`~]*[ \t]*$|^[ \t]*(?:`{3,}|~{3,})[^\n]*\n[\s\S]*$/gm;
export const INLINE_CODE_RE = /`[^`\n]*`/g;
export function stripCode(body) {
  return body.replace(FENCE_RE, '').replace(INLINE_CODE_RE, '');
}

export function extractSections(body) {
  const clean = stripCode(body);
  const sections = [];
  let current = null;
  for (const line of clean.split('\n')) {
    const h = /^##\s+(.+?)\s*$/.exec(line);
    if (h) {
      current = { heading: h[1], text: '' };
      sections.push(current);
    } else if (current) {
      current.text += line + '\n';
    }
  }
  return sections;
}

export function extractCitations(text) {
  return [...stripCode(text).matchAll(/\[@([a-z0-9-]+)\]/g)].map((m) => m[1]);
}

// Internal links use URL schemes: topic:<id>, glossary:<id>, case:<slug>. Optional "<domain>/" prefix.
// Every link that uses an internal scheme is returned; one that is not exactly <scheme>:[<domain>/]<id>[#frag]
// comes back with malformed: true so the validator can reject it instead of letting it ship as a dead href.
export const INTERNAL_TARGET_RE = /^(topic|glossary|case):(?:([a-z0-9]+(?:-[a-z0-9]+)*)\/)?([a-z0-9]+(?:-[a-z0-9]+)*)(#[A-Za-z0-9_-]*)?$/;
export function extractInternalLinks(text) {
  return [...stripCode(text).matchAll(/\]\(\s*((?:topic|glossary|case):[^)]*)\)/gi)].map((m) => {
    const t = INTERNAL_TARGET_RE.exec(m[1]);
    return t ? { scheme: t[1], domain: t[2] ?? null, id: t[3] } : { malformed: true, raw: m[1] };
  });
}

export function wordCount(body) {
  return stripCode(body).split(/\s+/).filter(Boolean).length;
}

export function loadRegistry() {
  return readYaml(path.join(DOMAINS_DIR, 'registry.yaml'));
}

function readDoc(file) {
  const raw = fs.readFileSync(file, 'utf8');
  let parsed;
  try {
    parsed = parseFrontmatter(raw);
  } catch (e) {
    throw new Error(`${path.relative(ROOT, file)}: ${e.message}`);
  }
  const { data, body } = parsed;
  return { file: path.relative(ROOT, file), data, body };
}

export function loadDomain(id) {
  const dir = path.join(DOMAINS_DIR, id);
  const meta = readYaml(path.join(dir, 'domain.yaml'));
  const curriculum = readYaml(path.join(dir, 'curriculum.yaml'));
  const glossaryFile = path.join(dir, 'glossary.yaml');
  const glossary = fs.existsSync(glossaryFile) ? readYaml(glossaryFile) : { terms: [] };

  const documents = [];
  const strayFiles = [];
  const topicsDir = path.join(dir, 'topics');
  if (fs.existsSync(topicsDir)) {
    for (const topicDir of fs.readdirSync(topicsDir, { withFileTypes: true })) {
      if (!topicDir.isDirectory()) continue;
      for (const f of fs.readdirSync(path.join(topicsDir, topicDir.name))) {
        const full = path.join(topicsDir, topicDir.name, f);
        const type = f.replace(/\.md$/, '');
        if (!f.endsWith('.md') || !TOPIC_DOC_TYPES.includes(type)) {
          strayFiles.push(path.relative(ROOT, full));
          continue;
        }
        documents.push({ ...readDoc(full), topicDir: topicDir.name, type });
      }
    }
  }
  const caseStudies = [];
  const csDir = path.join(dir, 'case-studies');
  if (fs.existsSync(csDir)) {
    for (const f of fs.readdirSync(csDir)) {
      if (!f.endsWith('.md')) continue;
      caseStudies.push({ ...readDoc(path.join(csDir, f)), slug: f.replace(/\.md$/, ''), type: 'case-study' });
    }
  }
  const questions = [];
  const qDir = path.join(dir, 'questions');
  if (fs.existsSync(qDir)) {
    for (const f of fs.readdirSync(qDir)) {
      if (!f.endsWith('.yaml')) continue;
      questions.push({ file: path.relative(ROOT, path.join(qDir, f)), topicDir: f.replace(/\.yaml$/, ''), data: readYaml(path.join(qDir, f)) });
    }
  }
  return { id, dir, meta, curriculum, topics: curriculum?.topics ?? [], glossary, documents, caseStudies, questions, strayFiles };
}

export function loadAll() {
  const registry = loadRegistry();
  return registry.domains.map((d) => ({ ...loadDomain(d.id), research: d.research, researchKinds: d.research_kinds ?? null }));
}

export function statusRank(s) {
  return STATUS.indexOf(s);
}
