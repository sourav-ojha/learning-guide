You are establishing a new domain in a personal engineering learning guide. Domain id: **{{DOMAIN}}**. Operator notes: **{{FOCUS}}**.

Read first, as binding: `research/RULES.md`, `research/LESSONS.md`, `docs/content-spec.md`, `docs/authoring-brief.md`, `docs/adding-a-domain.md`. Use `domains/networking/` as the reference for structure and level of detail.

The operator has already scaffolded `domains/{{DOMAIN}}/` and registered it. If its `curriculum.yaml` already contains topics, do not rebuild it: develop the highest-ranked unblocked candidates from `research/out/candidates.json` instead (step 4).

Otherwise:

1. Research the scope of the domain from authoritative overviews (standards bodies, official documentation, well-regarded engineering references). Record them in the report.
2. Fill in `domains/{{DOMAIN}}/domain.yaml` (description, `rationale`, tracks) and `curriculum.yaml`. The curriculum must be a complete roadmap: foundation, practical engineering, advanced and specialised topics, each with objectives, prerequisites, difficulty, importance and expected material. Every topic starts as `planned`. List order is the learning order and must respect prerequisites.
3. You may not edit `research/sources.yaml` or `domains/registry.yaml`. Propose trusted hosts and feeds for the domain in the report so the operator can add them.
4. Develop at most three foundation topics (notes and guide) to `draft`. Do not attempt more.
5. Write the report to `research/reports/{{DATE}}-{{DOMAIN}}-init.md`. Run `npm run validate`. Do not commit or push.
