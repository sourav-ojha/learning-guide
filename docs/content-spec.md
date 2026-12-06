# Content specification

The contract for every document under `domains/`. `npm run validate` enforces the mechanical parts; the editorial rules are enforced in review. Human authors and the research automation follow the same rules.

## Reader

A full-stack engineer with about five years of production experience (Node.js, React, databases, AWS, APIs). Assume they have used the thing; do not assume they know how it works underneath. Never explain what an API, a server or a request is. Build from what a working engineer has already seen: a `curl` hanging, a 502 from a load balancer, a security group rule.

## Editorial rules

1. **Accuracy over coverage.** Every non-obvious technical claim carries a citation to a source you actually opened and read during this piece of work. If a claim cannot be verified, either drop it or state the uncertainty in the sentence itself ("commonly reported, not specified in the RFC").
2. **Never fabricate.** No invented numbers, benchmarks, incidents, quotes, authors, dates or URLs. Leave optional reference fields out when the source does not state them.
3. **Source priority.** (1) specifications and standards, (2) official documentation, (3) engineering write-ups and postmortems from organisations that operate the system, (4) original papers, (5) other reputable technical sources. Prefer the primary source over an article summarising it. Vendor marketing pages, SEO tutorials and Q&A answers are not sources.
4. **Original synthesis.** Explain in your own words. Quote at most one short sentence per source. Do not mirror a source's structure.
5. **Density.** No introductions that restate the title, no "in today's world", no summary that repeats the body. A sentence that could be deleted without losing information is deleted. Prefer a concrete example, command, table or small ASCII diagram to a paragraph of description.
6. **Practical framing.** For each mechanism: how it works, why it exists, where you meet it, how it fails, how you would notice, what decision it influences.
7. **80/20.** Lead with what is needed to reason about production behaviour; the guide opens with an explicit `## The 80/20` section and names what can be deferred. Depth that most readers will not need belongs in a deep dive, not in the guide. Budgets are deliberately tight (notes 700, guide 2200 words): learning speed beats completeness. A document may raise its own limit with `word_budget:` in its frontmatter (caps: notes 900, guide 3300) when the depth is evidence or failure modes that cannot be cut; the override is an exception that should be reviewed, not a new default. Cut by deleting what a working engineer already knows or can look up, never by deleting evidence or failure modes.
8. **Command output is real or labelled.** Output you captured in this piece of work may be shown as real. Output you could not capture (no shell, wrong operating system) must be labelled illustrative, show only the shape the tool's documentation supports, and use obviously example values. Never present invented output as a capture.
9. **Defaults drift.** When stating an implementation default (a kernel sysctl, a browser limit, a cloud quota), name the implementation and cite it. Do not present one implementation's default as the protocol's behaviour.
10. **Non-destructive edits.** When improving an existing document, change what needs changing. Do not rewrite sections whose content is already correct, and never change topic ids, reference ids that are still cited, or file names.

## Layout

```
domains/<domain>/
  domain.yaml              domain metadata and tracks
  curriculum.yaml          topics, in recommended learning order
  glossary.yaml            terms that do not deserve a full topic
  topics/<topic-id>/
    notes.md               quick notes
    guide.md               learning guide
    lab.md                 hands-on lab, its own tab
    deep-dive.md           optional
  case-studies/<slug>.md   real incidents, migrations, architecture decisions
```

## Curriculum entries

Schema: `schemas/curriculum.schema.json`. Three independent classifications:

| Field | Values | Meaning |
|---|---|---|
| `difficulty` | basic, intermediate, advanced, expert | How hard it is to understand given the prerequisites |
| `importance` | essential, most-used, good-to-know, rare, specialized | How often it matters in day-to-day engineering |
| `status` | planned, researching, draft, reviewed, published | Maturity of the learning material, not of the curriculum entry |

`core: true` marks the short path published at `/<domain>/start/`. It is a curation decision, separate from `importance`: a topic can be a prerequisite on the path without being essential day to day. Every prerequisite of a core topic must also be core (validated). Keep `essential` for the dozen or so topics that explain most incidents; reading time on the start page is derived from guide word count, not stored.

`tier` (foundation, practice, advanced, specialized) places the topic in the roadmap. List order in `curriculum.yaml` is the recommended learning order; a prerequisite must appear before the topics that need it.

Status rules:

- `planned`, `researching`: no documents exist for the topic.
- `draft`: `notes.md` and `guide.md` exist and pass validation. Written or generated, not yet checked by a human.
- `reviewed`: a human has read it against the sources. Requires a `review: {by, date}` record.
- `published`: reviewed and considered complete for its expected material.
- Automation may move a topic to `draft` at most. It may never set or unset `reviewed` or `published`.

Topic ids are permanent. To remove a topic, move its id to `retired` with a reason. A topic added after the baseline needs `added` and a `justification` that states the gap it fills, why existing topics do not cover it, and why it should be added now.

## Document frontmatter

Topic documents (`schemas/document.schema.json`):

```yaml
---
domain: networking
topic: tcp                 # must equal the directory name
type: guide                # notes | guide | lab | deep-dive, must equal the file name
title: TCP
updated: 2026-11-30        # date of the last substantive change
references:
  - id: rfc9293            # kebab-case, unique in this document
    title: "RFC 9293: Transmission Control Protocol (TCP)"
    url: https://www.rfc-editor.org/rfc/rfc9293
    org: IETF              # optional
    author: W. Eddy (Ed.)  # optional, only if stated by the source
    published: 2022-08     # optional, YYYY | YYYY-MM | YYYY-MM-DD, only if stated by the source
    accessed: 2026-11-30   # date you opened the URL and confirmed it supports the claims
    section: "3.5 Establishing a Connection"   # optional but encouraged
    kind: spec             # spec | official-docs | engineering | paper | book | other
    volatility: fast       # optional: stable | slow | fast (cloud limits and defaults are fast)
    verify_by: 2027-06-01  # optional, must be after accessed; required in practice for volatility: fast
    anchors:               # optional: verbatim quotes that carry the claims you took from this source
      - quote: "can support up to 55,000 simultaneous connections to each unique destination"
        supports: "NAT gateway 55,000 limit applies per unique destination"
---
```

**Anchors.** `npm run validate` only checks that a citation resolves to a reference, not that the source supports the claim. An anchor records the sentence fragment that does (20 to 30 words max, copied verbatim, plus the claim it backs). `node scripts/check-anchors.mjs` fetches each page weekly and fails if a quote is gone, which means the source changed and the claim needs re-checking. It cannot judge whether a quote really supports a claim; a reviewer still does that. Add anchors for numbers, defaults, limits and "must/should" wording first. **Anchor gate:** `npm run validate` fails when a reference is cited in a sentence with a number-with-unit, a default, a limit or must/should/never wording and has no anchors at all (the check is per reference, not per sentence, and is a heuristic). References that were already unanchored when the gate was introduced are listed in `research/anchor-baseline.json`; that file is a human-maintained ratchet (automation may not edit it), entries are only ever removed, and an entry that is no longer needed shows as a stale-baseline warning. Do not add an entry to get a build green: anchor the reference. `check-anchors` also lists references past `verify_by`. `npm run claim-coverage` is a report-only, offline check that lists risky sentences no anchor appears to back (word overlap with the anchor's `supports` line); it never fails the build. See `docs/design-sentence-anchors.md`.

Case studies (`schemas/case-study.schema.json`) use `type: case-study` and add `summary`, `topics` (topic ids), `organization`, `kind` (incident | migration | architecture | operations) and optional `event_date`.

## Practice questions

`domains/<id>/questions/<topic>.yaml` (`schemas/questions.schema.json`) holds scenario questions for retrieval practice: `id` (`<topic>-<n>`), `kind` (diagnose | predict | decide | explain), `scenario`, `question`, `answer`, `section` (an H2 in the topic's guide) and `refs` (reference ids of that guide). Validation checks the section and refs exist, not that the answer is right: every answer must be independently checked against the guide before merging. Each fact in an answer must already be in the guide; label derivations. Topics with questions get a Practice tab, and `/<domain>/review/` serves a spaced-review queue (1, 3, 7, 21 days) stored in the browser's localStorage only.

## Body syntax

- Standard Markdown (GFM tables and fenced code). No H1; sections are H2, subsections H3.
- **Citation:** `[@ref-id]` right after the claim it supports. Every citation must resolve to a reference and every reference must be cited.
- **Internal links** use URL schemes so they survive restructuring:
  - `[TCP](topic:tcp)` links to a topic
  - `[MSS](glossary:mss)` links to a glossary term
  - `[the 2021 outage](case:facebook-2021-bgp-dns-outage)` links to a case study
  - Cross-domain: `topic:<domain>/<id>`.
- Diagrams: ASCII in a fenced block. Keep them under 72 columns.
- **Callouts** are blockquotes whose first line is a marker. Use them sparingly: one or two per section at most, or nothing stands out.
  - `> [!KEY]` the one idea to keep from this section
  - `> [!TIP]` a practical shortcut
  - `> [!NOTE]` context, such as where captured output came from
  - `> [!WARNING]` a pitfall that causes real incidents
  - `> [!PREDICT]` (labs) ask the reader to commit to an answer before running the step
  - `> [!EXPECTED]` (labs) the captured result and what it shows; collapsed until the reader opens it
  Markers are rendered after sanitizing, so they add fixed markup only. An unknown marker stays a plain quote.

## Templates

Required H2 sections must appear with exactly these headings, in this order. Extra H2 sections are allowed between them when they earn their place.

### Quick notes (`notes.md`), budget 700 words

For rapid understanding and later revision. Bullets and tables, not prose.

| Section | Content |
|---|---|
| `## Core ideas` | The 3 to 6 ideas that carry most of the topic |
| `## Key mechanisms` | How the important parts work, compressed |
| `## Facts worth remembering` | Numbers, limits, defaults, header sizes, port numbers, each cited |
| `## Common misconceptions` | Wrong belief, then what is true |
| `## Practical implications` | What this changes about how you build, configure or debug |
| `## Terminology` | Term and one-line definition; link glossary entries where they exist |

### Learning guide (`guide.md`), budget 2200 words

| Section | Content |
|---|---|
| `## Why it matters` | What the thing is and the production problems it explains. Short. |
| `## The 80/20` | Recommended (warning when missing). Place it right after "Why it matters". The 3 to 6 ideas that explain most production behaviour, each in one or two sentences, then a `Defer:` line naming what can wait. A reader who stops here should still reason correctly about the common cases. |
| `## How it works` | The mechanisms, in the order a request or packet meets them. Use H3 subsections. |
| `## Practical examples` | Real commands with real output shape, configurations, worked calculations |
| `## Failure modes` | Symptom, cause, how to confirm |
| `## Trade-offs` | Decisions an engineer actually makes and what each option costs |
| `## Troubleshooting` | A procedure: what to check first, which tool, what the output means |
| `## Related topics` | Links with one line on how each relates. Also state what to defer. |

### Lab (`lab.md`), budget 1500 words

Shown as its own tab: reading and doing are different modes. Runs in about 20 minutes on a laptop with Docker.

| Section | Content |
|---|---|
| `## Goal` | What the reader will see for themselves, and how long it takes |
| `## Setup` | Commands to start from nothing; say if it reuses an earlier lab |
| `## Steps` | H3 per step: the command, a `[!PREDICT]` question, then `[!EXPECTED]` with captured output (rule 8) and one or two lines on what it shows |
| `## Clean up` | How to remove what the lab created |

Cite only where a step's explanation states a fact; captured output needs no citation, but say where and on which version it was captured.

### Deep dive (`deep-dive.md`), budget 3500 words

Only when the guide cannot hold depth that is genuinely useful: internals, edge cases, implementation-specific behaviour, the exact wording of a specification. Starts with `## Scope`, which says what the guide already covers, what this adds, and who needs it. Remaining structure is free.

### Case study (`case-studies/<slug>.md`), budget 1800 words

| Section | Content | Source of statements |
|---|---|---|
| `## Context` | The system and its scale as the source describes it | Documented |
| `## What happened` | Timeline or challenge | Documented |
| `## System behavior` | The mechanisms involved, linked to topics | Documented, plus background from the guide |
| `## Root cause` or `## Decision rationale` | Only what the source establishes. Say so when it does not. | Documented |
| `## Resolution` | What was done | Documented |
| `## Lessons from the source` | Lessons the organisation itself drew | Documented |
| `## Applying it` | What this means for the reader's own systems | **Interpretation**. The frontend labels this section as such. |

Outside `## Applying it`, any inference that goes beyond the source is written as inference ("the write-up does not say, but ...").

### Glossary (`glossary.yaml`)

One or two sentences per term, under 400 characters. For terminology that is useful but does not deserve a topic. Link the topics where the term matters with `topics: [...]`. A term that needs more than two sentences is a topic section, not a glossary entry.

## Not allowed in bodies

Raw HTML (write literal angle brackets inside code spans or fences), link targets other than `https:`, `mailto:` and the internal schemes, and reference-style link definitions. Documents are rendered to HTML as written, and some are drafted by automation from web sources, so the validator rejects anything that could carry script.
