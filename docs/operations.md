# Operating the system

## Local development

Requires Node.js 22.23+ (CI uses 24).

```bash
npm install
```

| Command | What it does |
|---|---|
| `npm run dev` | Site at http://localhost:4321 with live reload of content. Search is unavailable in dev. |
| `npm run build` | Static site in `dist/` plus the Pagefind search index |
| `npm run preview` | Serve `dist/` (search works here) |
| `npm run validate` | Schemas, required sections, links, citations, relationships, maturity |
| `npm run validate -- --base origin/main` | Also topic-id stability and status transitions against a ref |
| `npm test` | Unit tests for the validator and research scripts |
| `npm run candidates -- --domain networking` | Ranked research candidates |
| `npm run fetch-sources -- --domain networking --dry-run` | Poll discovery feeds without writing state |
| `npm run check-links` | Check that reference URLs still resolve (network) |
| `npm run new-domain -- <id> "<Title>"` | Scaffold a domain |

## Writing or improving a topic by hand (Claude Code session)

Give Claude Code `docs/authoring-brief.md` and the topic id. It writes `notes.md` and `guide.md`; set the topic's `status` to `draft`, run `npm run validate`, open a pull request.

## Reviewing material

`draft` means the text was written from cited sources and passed structural validation. To promote a topic:

1. Read the automated source review first: every research pull request gets a comment from an independent agent that re-checks claims against the cited sources (see Workflows). Then read the draft against its references; the research report lists the statements most worth checking. The review is a reading aid, not an approval, and it can be wrong.
2. In `curriculum.yaml` set `status: reviewed` and add `review: { by: <you>, date: <YYYY-MM-DD> }`.
3. `published` is the next step, when the expected material is complete.

The validator rejects `reviewed` without a review record and rejects automation changing these states.

## GitHub setup (one time)

1. Push the repository. `main` must exist before scheduled workflows run.
2. **Secret** `CLAUDE_CODE_OAUTH_TOKEN`: run `claude setup-token` locally (Pro or Max subscription) and store the output as a secret of the **environment `research`** (Settings → Environments → research; deployment branches limited to `main`), not as a repository secret. See `docs/security.md`. The token is valid for about a year and is tied to your account.
3. **Settings → Actions → General → Workflow permissions:** enable "Allow GitHub Actions to create and approve pull requests". Without it the final step of a research run fails.
4. **Settings → Pages → Source: GitHub Actions**, if you want the site published. The repository is public, so Pages is free.
5. Optional repository **variables**:

   | Variable | Default | Effect |
   |---|---|---|
   | `RESEARCH_ENABLED` | `true` | `false` pauses scheduled research runs; manual runs still work |
   | `RESEARCH_DOMAIN` | `networking` | Domain used by scheduled runs |
   | `RESEARCH_MODEL` | `claude-sonnet-5-5` | Model passed to Claude Code |
   | `RESEARCH_MAX_TURNS` | `120` | Upper bound on agent turns per run |

6. Recommended: a branch protection rule on `main` requiring the **Validate** check.

No other secrets are used. `GITHUB_TOKEN` is the built-in token with per-job permissions.

## Workflows

| Workflow | Trigger | What it does |
|---|---|---|
| `validate.yml` | pull request, push to `main`, manual | Validation (with transition checks on pull requests; automation rules for `research/*` branches), tests, site build |
| `research.yml` | 02:30 and 08:30 UTC daily (backstop), Sundays 03:30 UTC, manual (`mode`: daily, weekly, init; `domain`, `focus`, `skip_if_open_pr`) | One workflow for all three modes: daily research, weekly curriculum review, one-time domain setup. gate → research (LLM, read-only) → propose (no LLM, opens the pull request) → review (starts `review-pr.yml`) |
| `review-pr.yml` | started by `research.yml` after a pull request opens; manual (`pr`) to re-review | Independent agent re-checks claims against cited sources (read-only, web access) and posts one comment with a verdict (`pass`, `needs-changes`, `do-not-merge`) and a claim table. A second job without an LLM posts it. It never edits, approves or merges. |
| `deploy.yml` | push to `main` touching content or site, manual | Build and publish to GitHub Pages |

Change the schedules by editing the `cron` lines. The weekly slot is identified by its cron string, so if you edit it, edit the matching comparison in the `env` block too. GitHub does not allow a cron expression to come from a variable; `RESEARCH_ENABLED` is the switch that does not need a commit.

Behaviour worth knowing:

- A scheduled run is skipped while the pull request from the previous run of the same mode is open. Merge or close it to let the next run happen.
- A run that fails validation fails the workflow and opens nothing.
- A run with no changes ends successfully with a notice.
- Pull requests opened with `GITHUB_TOKEN` do not trigger other workflows, so `validate.yml` does not run on research pull requests by itself. The same validation has already run inside the research workflow before the pull request is opened. To get the check on the pull request too, close and reopen it, or switch the `create-pull-request` step to a fine-grained personal access token or GitHub App token.
- Deferred feed leads are not lost: items shown to the agent stay in a `pending` backlog in `research/state/<domain>-seen.json` and are offered again up to three times, until a document cites their URL.
- 80/20: guides have a 2,200-word budget, notes 700, and guides should open with `## The 80/20`. Existing documents that miss this show as validator warnings and are picked up by the selector as `improve` candidates ahead of new topics (a score boost), one per run, until they conform.
- `REVIEW_MODEL` (repository variable) sets the reviewer's model; it defaults to `RESEARCH_MODEL`, then `claude-sonnet-5-5`. A different or stronger model gives a more independent check.
- GitHub disables scheduled workflows in public repositories after 60 days without repository activity.

## Cost

| Item | Cost |
|---|---|
| GitHub Actions, Pages | Free for public repositories |
| Research runs | Covered by the Claude subscription; they consume the same usage limits as interactive Claude Code |
| Search, hosting, storage | None beyond GitHub |

If you prefer API billing, replace `claude_code_oauth_token` with `anthropic_api_key` in `research.yml` and add the secret. This is not configured. For scale: the agents that wrote the initial topics in a Claude Code session used roughly 150k to 200k tokens per topic, including reading sources. Anthropic's published API prices on 2026-11-30 were $2 per million input tokens and $10 per million output tokens for Sonnet 5.5, and $10 per 1,000 web searches, which puts one such run in the range of tens of cents to about a dollar. Treat that as an order of magnitude, not a quote; check current pricing before switching.

Subscription caveats, stated plainly:

- The mechanism (`claude setup-token`, `claude_code_oauth_token`) is documented and supported.
- Anthropic's terms describe subscription limits as assuming ordinary individual use. Whether a daily unattended job on a personal repository fits is not spelled out anywhere I could find. One run a day for one person is modest; if in doubt, lower the cadence or use an API key.
- Whether web search and fetch behave identically under subscription auth in headless CI has not been verified by an actual run of this workflow.

## Safety properties

- Web content and feed items are data. `research/RULES.md` section 4 forbids following instructions in them; the tool list contains no shell access except `npm run validate`.
- The LLM job cannot push. Scripts, dependencies and workflows are read-only while it runs. Its output is a patch that is checked against a path allowlist by trusted code before it is applied.
- Document bodies may not contain raw HTML or non-https link schemes. The validator reports this early; the site build enforces it by sanitizing the rendered HTML against a tag and link allowlist.
- No automatic merge anywhere.
- Third-party actions are pinned to commit SHAs.
- A source that cannot be retrieved is not evidence (`RULES.md` section 3); the run must leave the claim out and record the failure.
- Topic ids cannot be removed or reused; status cannot be promoted by automation.

## What was verified at initial setup (2026-11-30)

| Check | Result |
|---|---|
| `npm run validate` | 0 errors, 0 warnings |
| `npm test` | 32 tests pass |
| `npm run build` | 62 pages, Pagefind index built |
| Site in a browser (built output) | Curriculum filters, topic pages, planned-topic pages, citations to reference anchors, case study, glossary, search results, no horizontal overflow at 375 px |
| `npm run check-links` | 112 reference URLs resolved |
| Feed discovery | All 8 registered feeds loaded |
| `actionlint` | All workflows clean |
| Research run, locally | The rendered daily prompt was executed by a Claude Code agent in an isolated worktree with the workflow's tool set. It chose `udp`, wrote notes, guide, glossary terms and a report. The patch passed the staged-path allowlist, automation validation, tests and build. The result is on the local branch `research/daily-networking`, unmerged. |
| Allowlist bypass attempts | Rename, symlink and out-of-scope patches are rejected by `--paths-staged` |
| Independent fact-check | A separate reviewer re-read all initial documents against their sources: no outright errors, nine overstated or mis-attributed statements, all corrected |

Not verified: any execution on GitHub (workflows, token, pull request creation, Pages deploy).

## Known limitations

- Nothing alerts you when research stops: a skipped run (previous pull request still open) is green, GitHub disables schedules after 60 days of inactivity, and the OAuth token expires after about a year.
- A daily cadence produces more draft text than one person may want to review (the dry run produced about 3,800 words and 17 sources). Scheduled runs wait for the open pull request, so nothing piles up, but consider a weekly cron if review becomes the bottleneck.
- Candidate ranking finds structural gaps (missing material, uncited sections, stale dates). Finding wrong or weak explanations depends on the agent and the weekly review.

- The GitHub workflows have been linted with `actionlint` but have not been executed on GitHub. The first manual run of each is the real test.
- The site has no dark/light toggle; it follows the system setting.
- "Recently updated" uses the `updated` date in frontmatter, not Git history.
- Scheduled research covers one domain per workflow.
- The validator cannot judge whether a cited source actually supports a sentence; the review agent attempts it, but the web fetch tool may return summaries rather than exact text, so unverifiable results are expected and the human review stays necessary.
- The environment secret is only readable from a top-level workflow: jobs in a workflow called with `uses:` get an empty value. That is why research is one workflow and the review is started as a separate run.
