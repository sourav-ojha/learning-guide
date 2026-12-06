#!/usr/bin/env node
// Deterministic research-candidate selection. No network, no LLM.
// Ranks what is most worth researching next from the curriculum and the content on disk.
//   node scripts/research/select-candidates.mjs --domain networking [--limit 8] [--out file.json] [--stale-days 180]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, loadAll, loadRegistry, statusRank, wordCount } from '../lib/content.mjs';
import { validateDomains } from '../lib/validate-core.mjs';
import { staleReferences } from '../lib/anchors.mjs';

const IMPORTANCE_WEIGHT = { essential: 50, 'most-used': 36, 'good-to-know': 20, rare: 8, specialized: 8 };
const TIER_WEIGHT = { foundation: 20, practice: 14, advanced: 6, specialized: 0 };
// A topic on the core path is what the learner reads first, so its accuracy and gaps matter more than an equally "important" topic off the path.
const CORE_BONUS = 25;
// Warning codes (from the validator) that mean a guide is hard to learn from, not just imperfect.
const STRUCTURAL = new Set(['over-budget', 'missing-section']);

// `warnings` are the validator's structured warnings: { file, code, message }.
export function selectCandidates(domain, { today = new Date().toISOString().slice(0, 10), staleDays = 180, warnings = [] } = {}) {
  const byId = new Map(domain.topics.map((t) => [t.id, t]));
  const position = new Map(domain.topics.map((t, i) => [t.id, i]));
  const docs = new Map();
  for (const d of domain.documents) {
    if (!docs.has(d.topicDir)) docs.set(d.topicDir, new Map());
    docs.get(d.topicDir).set(d.type, d);
  }
  const caseTopics = new Set(domain.caseStudies.flatMap((c) => c.data?.topics ?? []));
  // How many topics (transitively) wait on this one: developing it unlocks more of the roadmap.
  const dependants = new Map(domain.topics.map((t) => [t.id, new Set()]));
  for (const t of domain.topics) {
    const stack = [...t.prerequisites];
    while (stack.length) {
      const p = stack.pop();
      if (!dependants.has(p) || dependants.get(p).has(t.id)) continue;
      dependants.get(p).add(t.id);
      stack.push(...(byId.get(p)?.prerequisites ?? []));
    }
  }
  const daysSince = (date) => Math.floor((Date.parse(today) - Date.parse(date)) / 86400000);
  const candidates = [];

  for (const t of domain.topics) {
    const base = IMPORTANCE_WEIGHT[t.importance] + TIER_WEIGHT[t.tier] + (t.core ? CORE_BONUS : 0);
    const topicDocs = docs.get(t.id) ?? new Map();
    const developed = statusRank(t.status) >= statusRank('draft');

    if (!developed) {
      const blockedBy = t.prerequisites.filter((p) => statusRank(byId.get(p)?.status) < statusRank('draft'));
      const unlocks = dependants.get(t.id).size;
      const reasons = [`${t.importance} / ${t.tier} topic with no learning material`];
      if (unlocks) reasons.push(`prerequisite (direct or transitive) of ${unlocks} topic(s)`);
      if (blockedBy.length) reasons.push(`prerequisites not yet developed: ${blockedBy.join(', ')}`);
      candidates.push({
        kind: 'develop',
        topic: t.id,
        title: t.title,
        // Blocked topics stay visible; the final sort puts them after everything unblocked.
        // Unlock count is the tie-break between equally important topics, then curriculum order.
        score: base + Math.min(unlocks, 40) * 0.5 - position.get(t.id) / 100,
        blockedBy,
        reasons,
        expected: t.expected_material.filter((m) => m === 'notes' || m === 'guide'),
      });
      continue;
    }

    const missing = t.expected_material.filter((m) => (m === 'case-study' ? !caseTopics.has(t.id) : !topicDocs.has(m)));
    if (missing.length) {
      candidates.push({
        kind: 'complete',
        topic: t.id,
        title: t.title,
        score: base * 0.45 + missing.length * 3,
        blockedBy: [],
        reasons: [`expected material not yet written: ${missing.join(', ')}`],
        expected: missing,
      });
    }

    const problems = [];
    let structural = false;
    for (const [type, doc] of topicDocs) {
      const refs = doc.data?.references ?? [];
      const own = warnings.filter((w) => w.file === doc.file);
      for (const w of own) { problems.push(w.message); if (STRUCTURAL.has(w.code)) structural = true; }
      if (type !== 'notes' && type !== 'lab' && refs.length < 3) problems.push(`${type}.md rests on only ${refs.length} reference(s)`);
      if (doc.data?.updated && daysSince(doc.data.updated) > staleDays) problems.push(`${type}.md not updated for ${daysSince(doc.data.updated)} days; re-verify against sources`);
      if (type === 'guide' && wordCount(doc.body) < 600) problems.push('guide.md is thin (< 600 words)');
    }
    if (problems.length) {
      candidates.push({
        kind: 'improve',
        topic: t.id,
        title: t.title,
        // Structural 80/20 problems (over budget, no "The 80/20" section) are worth fixing ahead of new topics:
        // a tight guide that exists beats a long one that is slow to learn from.
        score: base * 0.6 + Math.min(problems.length, 5) * 4 + (structural ? 25 : 0),
        blockedBy: [],
        reasons: problems,
        expected: [],
      });
    }
  }
  // References past their verify_by date: the facts taken from them may have changed.
  const stale = staleReferences([domain], today);
  for (const t of domain.topics) {
    const due = stale.filter((r) => r.file.includes(`/topics/${t.id}/`));
    if (!due.length) continue;
    candidates.push({
      kind: 'verify',
      topic: t.id,
      title: t.title,
      score: 55 + (t.core ? CORE_BONUS : 0) + Math.min(due.length, 5) * 2,
      blockedBy: [],
      reasons: due.map((r) => `reference "${r.id}" in ${r.file.split('/').pop()} is past verify_by ${r.verify_by}${r.volatility ? ` (${r.volatility})` : ''}; re-open the source`),
      expected: [],
    });
  }
  // Anything that can be worked on now comes before anything waiting on a prerequisite.
  candidates.sort((a, b) => (a.blockedBy.length > 0) - (b.blockedBy.length > 0) || b.score - a.score);
  for (const c of candidates) c.score = Math.round(c.score * 10) / 10;
  // A domain can limit what automation picks (registry `research_kinds`).
  return domain.researchKinds ? candidates.filter((c) => domain.researchKinds.includes(c.kind)) : candidates;
}

function main() {
  const args = process.argv.slice(2);
  const opt = (name, fallback = null) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
  const limit = Number(opt('--limit', 8));
  const out = opt('--out');
  const wanted = opt('--domain');
  const registry = loadRegistry();
  const all = loadAll();
  const { structured: warnings } = validateDomains(all, { registry });
  const domains = all.filter((d) => (wanted ? d.id === wanted : d.research));
  if (!domains.length) {
    console.error(`no matching domain${wanted ? ` "${wanted}"` : ''}`);
    process.exit(2);
  }
  const result = {
    generated: new Date().toISOString(),
    domains: domains.map((d) => {
      const candidates = selectCandidates(d, { staleDays: Number(opt('--stale-days', 180)), warnings });
      const counts = {};
      for (const t of d.topics) counts[t.status] = (counts[t.status] ?? 0) + 1;
      return { domain: d.id, status_counts: counts, total_candidates: candidates.length, candidates: candidates.slice(0, limit) };
    }),
  };
  if (out) {
    fs.mkdirSync(path.dirname(path.resolve(ROOT, out)), { recursive: true });
    fs.writeFileSync(path.resolve(ROOT, out), JSON.stringify(result, null, 2) + '\n');
  }
  for (const d of result.domains) {
    console.log(`\n${d.domain}: ${JSON.stringify(d.status_counts)}; top ${d.candidates.length} of ${d.total_candidates} candidates`);
    for (const c of d.candidates) console.log(`  ${String(c.score).padStart(5)}  ${c.kind.padEnd(8)} ${c.topic.padEnd(26)} ${c.reasons[0]}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
