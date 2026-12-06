// View model for the frontend, derived from the repository content on every build (and every request in dev).
import { loadAll, statusRank, wordCount, STATUS, TIERS, DIFFICULTY, IMPORTANCE, LABELS, TIER_LABELS } from '../../../scripts/lib/content.mjs';

export { STATUS, TIERS, DIFFICULTY, IMPORTANCE, LABELS, TIER_LABELS };

export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const url = (path = '') => base + String(path).replace(/^\//, '');

// Content cannot change during a production build, so read it once. In dev it is re-read per request.
let cached = null;
export function loadSite() {
  if (import.meta.env.PROD && cached) return cached;
  cached = build();
  return cached;
}

// Reading time only: guide words at 150 wpm (technical prose with code), rounded to 5 minutes. Labs and questions are not included.
const readMinutes = (body) => Math.max(5, Math.round(wordCount(body) / 150 / 5) * 5);

function build() {
  return loadAll().map((d) => {
    const byId = new Map(d.topics.map((t) => [t.id, t]));
    const docTypes = new Map();
    for (const doc of d.documents) {
      if (!doc.data) continue;
      if (!docTypes.has(doc.topicDir)) docTypes.set(doc.topicDir, new Map());
      docTypes.get(doc.topicDir).set(doc.type, doc);
    }
    const caseStudies = d.caseStudies
      .filter((c) => c.data)
      .map((c) => ({ slug: c.slug, ...c.data }))
      .sort((a, b) => String(b.event_date ?? '').localeCompare(String(a.event_date ?? '')));
    const topics = d.topics.map((t, index) => {
      const docs = docTypes.get(t.id) ?? new Map();
      const updated = [...docs.values()].map((x) => String(x.data.updated)).sort().at(-1) ?? null;
      return {
        ...t,
        index,
        position: index + 1,
        available: ['notes', 'guide', 'lab', 'deep-dive'].filter((x) => docs.has(x)),
        developed: statusRank(t.status) >= statusRank('draft') && docs.size > 0,
        updated,
        questions: (d.questions ?? []).find((q) => q.topicDir === t.id)?.data?.questions ?? [],
        readMinutes: docs.has('guide') ? readMinutes(docs.get('guide').body) : null,
        trackTitle: d.meta.tracks.find((x) => x.id === t.track)?.title ?? t.track,
        requiredBy: d.topics.filter((o) => o.prerequisites.includes(t.id)).map((o) => o.id),
        caseStudies: caseStudies.filter((c) => c.topics.includes(t.id)),
        glossary: (d.glossary?.terms ?? []).filter((g) => (g.topics ?? []).includes(t.id)),
      };
    });
    const counts = Object.fromEntries(STATUS.map((s) => [s, topics.filter((t) => t.status === s).length]));
    const recent = [
      ...d.documents.filter((x) => x.data).map((x) => ({ date: String(x.data.updated), kind: x.type, title: byId.get(x.topicDir)?.title ?? x.topicDir, href: `${d.id}/${x.topicDir}/${x.type === 'notes' ? '' : x.type + '/'}` })),
      ...caseStudies.map((c) => ({ date: String(c.updated), kind: 'case-study', title: c.title, href: `${d.id}/case-studies/${c.slug}/` })),
    ].sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
    return {
      id: d.id,
      meta: d.meta,
      topics,
      topic: (id) => topics.find((t) => t.id === id),
      caseStudies,
      glossary: [...(d.glossary?.terms ?? [])].sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' })),
      counts,
      developedCount: topics.filter((t) => t.developed).length,
      core: topics.filter((t) => t.core),
      questionCount: topics.reduce((n, t) => n + t.questions.length, 0),
      coreMinutes: topics.filter((t) => t.core).reduce((n, t) => n + (t.readMinutes ?? 0), 0),
      recent,
    };
  });
}

export const docLabel = { notes: 'Quick notes', guide: 'Learning guide', lab: 'Lab', 'deep-dive': 'Deep dive' };
