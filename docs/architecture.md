# Architecture and decisions

## Shape of the system

```
                       domains/  (source of truth, plain files in Git)
                       ├─ registry.yaml
                       └─ <domain>/ domain.yaml · curriculum.yaml · glossary.yaml
                                    topics/<id>/{notes,guide,deep-dive}.md
                                    case-studies/<slug>.md
                                 │
        ┌────────────────────────┼─────────────────────────┐
        ▼                        ▼                         ▼
 scripts/lib/content.mjs   (one loader, shared by everything below)
        │                        │                         │
 scripts/validate.mjs     scripts/research/*          site/ (Astro, static)
 schemas/*.json           research/RULES.md           reads content at build time
 tests/                   research/prompts/*          Pagefind search index
        │                        │                         │
        └──────────── .github/workflows ───────────────────┘
          validate · research-daily · curriculum-review · initial-setup · deploy
```

Boundaries:

| Concern | Lives in | Knows about |
|---|---|---|
| Curriculum data | `domains/*/curriculum.yaml`, `domain.yaml`, `glossary.yaml` | nothing |
| Learning material | `domains/*/topics`, `domains/*/case-studies` | topic ids, via `topic:` links |
| On-disk layout | `scripts/lib/content.mjs` | the only module that reads `domains/` |
| Validation | `scripts/lib/validate-core.mjs`, `schemas/` | content model |
| Research logic | `scripts/research/`, `research/` | content model, validator warnings |
| Frontend | `site/` | content model through `site/src/lib/model.mjs` |
| Automation | `.github/workflows/` | npm scripts only |

There is no database, no backend, no vector store and no agent framework. The research "agent" is Claude Code run headless with a prompt file, a rules file and a restricted tool list.

## Decisions

**D1. Networking first.** Confirmed as suitable: the reader already operates HTTP, DNS, TLS and VPCs daily without the underlying model, most hard production incidents present as network symptoms, and later domains depend on it. Recorded in `domains/networking/domain.yaml` (`rationale`).

**D2. YAML for the curriculum, Markdown with frontmatter for material.** Both diff well in pull requests, need no tooling to edit, and are validated by JSON Schema (`schemas/`). The curriculum is one file per domain so learning order is visible as list order and a reorder is a readable diff.

**D3. List order is the learning order.** No separate sequence field and no computed topological sort: the validator requires every prerequisite to appear earlier in the list, so the order a human reads is always a valid order to learn in.

**D4. Three independent classifications plus a tier.** `difficulty`, `importance` and `status` are separate enums with no cross-constraints. `tier` (foundation, practice, advanced, specialized) is the roadmap grouping asked for in the brief and is also independent.

**D5. Status is checked against the disk.** A topic cannot claim `draft` without `notes.md` and `guide.md`, and cannot be `planned` while documents exist. `reviewed` and `published` require a human `review` record, and automation is blocked from setting them. This is what keeps "an entry in the curriculum" from being mistaken for "material exists".

**D6. Portable link and citation syntax.** `[@ref-id]`, `topic:<id>`, `glossary:<id>` and `case:<slug>` are resolved by the validator and rewritten by the site. Content never contains site URLs, so routes can change without touching content, and broken links are build failures rather than 404s.

**D7. References are structured frontmatter.** Each reference has an id, URL and access date, optional author, publication date and section. The validator requires every citation to resolve and every reference to be cited. The site renders the list; `scripts/check-references.mjs` checks liveness weekly.

**D8. Astro 7, static output, no client framework.** Evaluated as requested. It renders Markdown at build time, ships no JavaScript by default, and the content is read through the same loader the validator uses. Astro 7's Markdown engine (Sätteri) does not take remark plugins, so the portable syntax in D6 is expanded by a small string preprocessor (`site/src/lib/markdown.mjs`) inside a custom content loader. MDX was not adopted: nothing needs components inside content, and plain Markdown keeps the material portable. Client JavaScript is limited to the curriculum filter (about 40 lines, progressive enhancement) and Pagefind on the search page.

**D9. Pagefind for search.** A static index built after `astro build`, loaded only on `/search/`. No search service.

**D10. Research runs as Claude Code in GitHub Actions on the subscription token.** `claude setup-token` produces a long-lived OAuth token for Pro and Max plans, and `anthropics/claude-code-action@v1` accepts it as `claude_code_oauth_token`; both are documented by Anthropic. No API key is required. Caveats are listed in `docs/operations.md`. An API key is a drop-in alternative and is not configured by default.

**D11. The LLM never holds write access.** The research job has a read-only token and produces a patch artifact. A second job, with no LLM, checks the patch against a path allowlist before applying it, re-validates, and opens the pull request. While the agent runs, everything outside the content paths is read-only on disk and its edit permission is limited to those paths, so the one command it may execute (`npm run validate`) cannot be turned into arbitrary code; no repository code runs in that job after the agent. Raw HTML and non-https link schemes are rejected by the validator, and the site build passes every rendered document through a parser-based allowlist sanitizer (`sanitize-html`: a fixed tag set, `https`/`mailto`/relative links only, no event handlers or URL-loading attributes), so drafted content cannot carry script into the site. The propose job applies the patch to the git index first and admits only added or modified regular files on allowlisted paths (no renames, deletions, symlinks or submodules) before anything reaches the working tree. A prompt-injected run can at worst propose bad content under `domains/` or `research/`, which a human reviews.

**D12. Deterministic steps are code, judgement is the model.** Candidate ranking, feed polling, de-duplication of seen sources, schema and link validation, transition rules and path allowlisting are plain Node scripts with tests. The model is used only for what needs reading and writing.

**D13. One open research pull request per mode and domain.** The branch name is fixed (`research/<mode>-<domain>`), and scheduled runs skip while that pull request is open. Unreviewed work does not pile up and subscription usage is not spent on runs nobody will read.

**D14. No quota.** The daily prompt asks for one unit of work, ranked errors first, then gaps, then planned topics, and allows a report-only outcome.

## Research pipeline, step by step

| Brief requirement | Implementation |
|---|---|
| Read curriculum and content | `scripts/lib/content.mjs` |
| Identify candidates | `scripts/research/select-candidates.mjs`: scores planned topics by importance, tier and how many topics they unlock; demotes topics with undeveloped prerequisites; adds `complete` (missing expected material) and `improve` (validator warnings, thin references, stale `updated`) candidates |
| Discover sources | `scripts/research/fetch-sources.mjs` polls the feeds in `research/sources.yaml`, keeps items on registered hosts that match domain keywords; the agent additionally uses web search |
| Evaluate credibility, relevance, novelty | Tiers in `research/sources.yaml`; rules in `research/RULES.md` section 3; novelty by searching the repository first |
| Extract, compare, decide | The agent, constrained by `RULES.md` sections 2, 5 and 6 |
| Generate changes | Files under the allowlisted paths only |
| Validate | `npm run validate` inside the run, then again with `--actor automation` and the path allowlist in the workflow |
| Report and propose | `research/reports/<date>-<domain>-<mode>.md` becomes the pull request body |

Detection of the problems listed in the brief:

| Problem | Detected by |
|---|---|
| Duplicate topics | Validator: duplicate ids, identical normalised titles |
| Duplicate content | Agent rule (search before writing); weekly review prompt item 3. Not mechanically detected. |
| Outdated material | `updated` older than 180 days becomes an `improve` candidate; weekly review; dead-link check |
| Contradictory claims | Agent rule (`RULES.md` section 6) and weekly review. Not mechanically detected. |
| Missing prerequisites | Validator: unknown ids, ordering; candidates list `blockedBy` |
| Unsupported claims | Validator: unresolved citations, uncited references, evidence sections with no citation (warning) |
| Weak sources | Source tiers and rejection rules; reviewer reads the "Sources used" table |
| Unjustified topics | Transition check: a new topic without `added` and `justification` fails validation |

## Risks and open decisions

- **Subscription use in CI.** Supported mechanism, but subscription limits are shared with interactive use and Anthropic's terms describe subscription limits as intended for ordinary individual use. A daily personal research run is a judgement call; see `docs/operations.md`.
- **Semantic checks are not mechanical.** Duplicate explanations and contradictions between documents rely on the agent and the reviewer.
- **Citation validity is structural.** The validator proves a citation points at a reference, not that the reference supports the claim. That is what `draft` versus `reviewed` expresses.
- **Feed discovery is shallow.** RSS only gives recent posts; older canonical write-ups are found by search.
