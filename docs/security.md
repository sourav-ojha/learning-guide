# Security

The repository is public, runs an AI agent in GitHub Actions with a subscription token, and is changed often with AI assistance. This page records the threat model, the controls, what is applied, and what is left to do. Repository settings are not in Git; the "Applied settings" table is the record of what was configured and should be re-checked after any settings change.

## Threats

| # | Threat | Impact |
|---|---|---|
| 1 | Token theft or abuse: anything that can run a workflow reads `CLAUDE_CODE_OAUTH_TOKEN` | Someone else spends your subscription |
| 2 | An unreviewed or malicious change reaches `main` (human, AI-assisted or bot), especially to workflows or scripts | Secret exposure, arbitrary code in CI, defaced site |
| 3 | Prompt injection: the research agent reads web pages and feeds written by others | Agent writes misleading content or tries to act outside its scope |
| 4 | Supply chain: a compromised action or npm package | Code running with workflow permissions |
| 5 | Script or markup injected through content into the published site | XSS for readers |
| 6 | Output of the agents posted publicly (PR comments, reports) | Phishing links, mentions, leaked data |

## Controls

### Already in place before this change

- All actions are pinned to commit SHAs; workflow `permissions: {}` at the top with narrow per-job grants; default `GITHUB_TOKEN` is read-only.
- The research agent job has a read-only token, makes everything except content paths read-only, and can only write content paths. A separate job without an LLM validates the patch against a path allowlist before opening the pull request. The review agent is read-only and its comment is posted by a job without an LLM. The review checkout is the trusted default branch, with the pull request under `pr/` as data only, and forks are refused.
- Content is validated (no raw HTML, only `https`, `mailto` and internal links), then sanitised again at render time with a parser-based allowlist.
- Automation can never set `reviewed` or `published`, and cannot change topic ids.
- Secret scanning and push protection are on. No workflow uses `pull_request_target` or `workflow_run`.

### Added in this change

- **`main` ruleset:** pull request required (no approvals needed, since there is one maintainer), the `validate` check required, force pushes and deletion blocked, conversations resolved before merge, squash merges only. No bypass actors: even the owner goes through a pull request.
- **Environment `research`:** only deployments from `main` can use it, and the OAuth token is stored there instead of as a repository secret. A workflow edited on a branch cannot read the token. Both LLM jobs declare `environment: research`.
- **Actions policy:** only GitHub-owned actions plus `peter-evans/*` and `anthropics/*`; SHA pinning required; approval required for workflow runs from all outside contributors.
- **Repository settings:** auto-merge, merge commits and rebase merges off; Dependabot alerts and security updates on; private vulnerability reporting on; CodeQL default setup on (actions and JavaScript/TypeScript).
- **Files:** `.github/dependabot.yml` (weekly npm and Actions updates, which also refresh SHA pins), `.github/CODEOWNERS`, `SECURITY.md`, a `zizmor` job in `validate.yml` that analyses the workflows themselves, and a Content-Security-Policy meta tag on the site.

## Applied settings (record)

| Setting | Value |
|---|---|
| Ruleset on `main` | PR required, 0 approvals, conversation resolution, status check `validate`, no force push, no deletion, squash only, no bypass |
| Environment `research` | deployment branches: `main` only; secret `CLAUDE_CODE_OAUTH_TOKEN` |
| Actions allowlist | GitHub-owned, `peter-evans/*`, `anthropics/*`, and `oven-sh/setup-bun` at one exact SHA (used inside `claude-code-action`; re-pin when that action's SHA changes); `sha_pinning_required: true` |
| Fork PR workflow approval | all external contributors |
| Merge methods | squash only; auto-merge off; delete branch on merge on |
| Code security | secret scanning with push protection, Dependabot alerts and security updates, CodeQL default setup, private vulnerability reporting |

## Operating notes

- **Research pull requests are held for approval.** A pull request opened by `github-actions[bot]` starts a `pull_request` run of `validate`, and the "approval required for all outside contributors" policy holds that run as "action required" until a maintainer approves it (observed 2026-12-05 and 2026-12-06). `research.yml` works around it: it starts `validate.yml` with `workflow_dispatch` on the research branch, and that check run satisfies the required `validate` check, so these pull requests can merge. The held `pull_request` run stays pending and is harmless. Two durable fixes, both owner decisions: create the pull requests with a fine-grained token limited to this repository (then the author is not the bot), or relax the Actions approval policy to first-time contributors only (this repository takes no fork pull requests).
- **Reviews are started by `review-dispatch.yml`** for pull requests from this repository that change `domains/**` (opened, reopened, ready for review), and by `research.yml` for the pull requests it opens. `review-pr.yml` always comments: the review, "not needed" when no document changed, or "no verdict" when the agent ended without one. It retries once in that case.
- **Moving the token.** A secret value cannot be read back, so moving it into the environment means setting it again: run `claude setup-token`, then `gh secret set CLAUDE_CODE_OAUTH_TOKEN --env research --repo <owner>/<repo>`, and only then delete the repository-level secret.
- **Rollback of the environment change:** revert the workflow commit and restore the repository secret.

## Still open

| Item | Why |
|---|---|
| Account hygiene | Use a passkey or 2FA on the owner account. Do not keep a second `gh` login with write access active for tools; use a fine-grained token limited to this repository. |
| Vibe-coding guardrails | Commit `.claude/settings.json` with deny rules (push to `main`, edit workflows, read `.env`); add a `CLAUDE.md` section (branches and PRs only, never print secrets, never change workflow permissions silently); local `gitleaks` pre-commit hook. |
| Sanitise agent output posted to PRs | Strip `@mentions` and cap length in the review comment. |
| Require code-owner review | Possible with the owner as a pull-request-only bypass actor; not enabled because one maintainer cannot approve their own pull request otherwise. |
| Bot-created pull requests | Switch to an App token so `validate` runs reliably (see operating notes). |
| Secret-scanning validity checks and non-provider patterns | The API accepted the request but both stayed `disabled`; they may need a setting in the web UI (Settings → Advanced Security) or are not available for this account. |
| Rotation and alerts | Rotate the OAuth token before it expires (about a year); alert when research silently stops. |

## Environment secret and reusable workflows

The token lives in environment `research`. Jobs in a workflow called with `uses:` receive an empty value for environment secrets (observed 2026-12-02), so the research pipeline is a single top-level workflow, `research.yml`, and the review is started as its own run by `gh workflow run review-pr.yml`. Do not reintroduce a reusable workflow for jobs that need the token.
