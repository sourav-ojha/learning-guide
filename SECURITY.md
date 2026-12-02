# Security policy

This is a personal learning project: a static site generated from Markdown, plus GitHub Actions that draft content with an AI agent.

## Reporting a vulnerability

Use GitHub's private vulnerability reporting: **Security → Report a vulnerability** on this repository. Please do not open a public issue for a vulnerability.

Useful reports include:

- a way to run script or inject markup through content that reaches the rendered site;
- a way to make a workflow expose the `CLAUDE_CODE_OAUTH_TOKEN` secret or write outside the allowed paths;
- a way to get unreviewed AI-written content into `main`.

Expect an acknowledgement within about a week. There is no bounty.

## Design

See `docs/security.md` for the threat model and the controls in place.
