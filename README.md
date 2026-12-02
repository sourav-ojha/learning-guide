# Engineering Learning Guide

A personal, continuously evolving engineering curriculum. Each domain is a roadmap in learning order; learning material is written progressively from primary sources, and every technical claim links to a reference. The repository is the source of truth and renders as a static site.

It is not a bookmark collection, a news feed, or a textbook generated up front. Most topics are deliberately still `planned`.

## Current state

| Domain | Topics | With material | Case studies | Glossary |
|---|---|---|---|---|
| [Networking](domains/networking/curriculum.yaml) | 48 | 6 (draft) | 1 | 58 terms |

Developed so far, all `draft` (written from cited sources, not yet human-reviewed):

| Topic | Material |
|---|---|
| Layered models and the journey of a packet | notes, guide |
| IP addressing and subnetting | notes, guide |
| TCP | notes, guide, deep dive |
| DNS resolution | notes, guide, case study (Facebook, October 2021) |
| HTTP semantics | notes, guide |
| TLS | notes, guide |

## Quick start

```bash
npm install
npm run dev        # http://localhost:4321
npm run validate   # content checks
npm test
npm run build && npm run preview   # production build with search
```

## Layout

```
domains/            content: registry, per-domain curriculum, glossary, topics, case studies
schemas/            JSON Schemas for all metadata
scripts/            validator, content loader, research scripts, domain scaffold
research/           rules, prompts, source registry, state, reports
site/               Astro frontend (static)
tests/              unit tests
.github/workflows/  validate, daily research, weekly review, initial setup, PR source review, deploy
docs/               specification and operating documentation
```

## Documentation

| Document | Read it for |
|---|---|
| [docs/content-spec.md](docs/content-spec.md) | Templates, metadata, citation and link syntax, editorial rules |
| [docs/architecture.md](docs/architecture.md) | Structure, decisions and their reasons, risks |
| [docs/operations.md](docs/operations.md) | Local commands, GitHub setup, secrets, workflows, cost, limitations |
| [docs/adding-a-domain.md](docs/adding-a-domain.md) | Adding a domain or a content type |
| [docs/security.md](docs/security.md) | Threat model, controls, applied repository settings, open items |
| [research/RULES.md](research/RULES.md) | What a research run may decide and change |

## How content grows

1. `npm run candidates` ranks gaps: planned topics whose prerequisites are done, missing expected material, weakly sourced or stale documents.
2. A research run (scheduled in GitHub Actions, or a local Claude Code session) picks one, reads primary sources, and writes or improves material under the rules.
3. Validation gates the change; it arrives as a pull request with a research report.
4. A human reviews against the sources and promotes `draft` to `reviewed`.

There is no content quota. A run that changes nothing is acceptable.
