# V1 audit: executive summary

Full report: [v1-learning-effectiveness-audit.md](v1-learning-effectiveness-audit.md). Audit date 2026-12-03. Audit only; nothing else in the repository was changed.

Labels: **[V]** verified by me, **[A]** reported by a fact-check agent, **[H]** hypothesis.

## Verdict

Will 30–60 minutes a day for six months make you a stronger engineer? **Not yet.** V1 is a good, honest *reference library* for networking. It is not yet a *learning system*. The gap is small to close and mostly does not need more documents.

## What V1 is [V]

48 networking topics, all `draft`, none human-reviewed. 97 documents, 1 case study, 67 glossary terms, 264 reference URLs (all resolve). Validator: 0 errors, 18 warnings. Tests: 34 pass. Site builds (98 pages). The pipeline design is careful: the LLM cannot push, status can only be promoted by a human, deterministic steps are tested code.

## What works

- Primary-source-first writing with honest labelling of derivations and illustrative output. Best example: `troubleshooting-method`.
- Failure-mode tables with a "confirm" column, and a per-guide `80/20` section in 40 of 47 guides.
- Numbers cited to official documentation held up: every AWS limit the agents checked matched its page [A].

## What does not

1. **No practice.** Body text is about 6–9 hours of reading against about 135 hours of your time. There are no questions, labs, exercises, review queue or progress state. Practice testing and spaced review are the best-supported techniques in the learning literature I looked at (Dunlosky et al. 2013, Roediger and Karpicke 2006, Cepeda et al. 2006).
2. **No curriculum-level 80/20.** 26 of 48 topics are `essential` or `most-used`; only 3 are skippable. No core path, no pre-test to skip what you know, no effort estimates.
3. **Trust is structural.** The validator checks that a citation resolves, not that the source says the sentence. Agent spot-checks: about 100 of 120 claims fully supported, about 15 partial, unsupported or self-contradictory [A]. Examples:
   - NAT gateway "55,000 connections per address" omits "per unique destination", so a worked example in `nat` is wrong in kind.
   - "NAT gateways are regional" is called a misconception; AWS now documents regional NAT gateways [V].
   - `connection-management` omits Node's 5 s `keepAliveTimeout`, the classic cause of intermittent ALB 502s [A].
   - `tcp` says RFC 9293 notes that apps disable Nagle; it does not [A].
   - The same documents contradict each other on slow-start arithmetic and retry amplification (243× vs 1,024×) [A].
4. **The research loop maintains well and discovers poorly.** 0 of 64 recorded feed items are cited anywhere [V]. With all topics drafted, its queue is "add a heading to seven old guides" plus missing case studies [V]. It has no learning-value signal, no contradiction or staleness detection, and no way to learn from what you got wrong.
5. **Thin on production incidents.** 1 case study of 15 expected; 14 of 640 references are engineering write-ups [V]. Database connectivity and language-runtime defaults are not covered [V: grep].
6. **Zero human review** of 97 documents; 39 topics arrived in one PR (#12) that no one could review in full.

## Scores (1–10)

| Dimension | Score |
|---|---|
| Curriculum quality | 6 |
| 80/20 effectiveness | 4 |
| Technical accuracy | 7 |
| Content quality | 6 |
| Practical usefulness | 5 |
| Research intelligence | 4 |
| Source quality | 7 |
| Content validation | 5 |
| Automation reliability | 6 |
| Learning experience | 3 |
| Frontend usability | 5 (code read, not browsed) |
| Maintainability | 7 |

Mean ≈ 5.4.

## What to do, in order

**P0**
1. Fix the known defects and remove "not verified in this run" wording from learner-facing text (Appendix A of the full report; about 2 days).
2. Add claim anchors: a short quote per numeric or "requires" claim, checked by script against the source, plus `volatility` and `verify_by` on references.
3. Publish a 16–19 topic **core path** with effort estimates; shrink `essential` to what is on it.

**P1**
4. Scenario questions (5–8 per core topic) with a local review queue and a pre-test that lets you skip.
5. Incident case studies as the research agent's main daily output (target 10–12).
6. Re-aim the candidate selector at stale facts, contradictions, incidents and missed objectives.
7. Six to eight guided labs with CI-captured expected output.
8. You review the core path against its sources and promote it to `reviewed`.

**P2/P3:** merge overlapping topics (about 48 → 42), single-source the timeout values, enforce reference hosts and section labels, add stall alerts; spaced-repetition tuning, concept graph and annotations stay future.

## Next milestone: V1.1 "trust, path, practice" (2–3 weeks, no new topics)

Fix defects; publish the core path; anchor the numeric claims of the core path; quiz page with local review queue for six topics; two labs; pause daily content generation until the selector is reworked.

## Confidence

High on the shape of the gaps (I read the code and counted). Medium on accuracy (agent-checked sample of 12 of 48 topics, partly through summarising fetches). Low on frontend feel (built, not browsed). External learning-science findings are from abstracts and search summaries, not full papers.
