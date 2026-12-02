# Adding a domain

Nothing in the validator, the research scripts or the frontend is specific to Networking. A domain is a directory under `domains/` plus one line in the registry.

1. **Scaffold.**

   ```bash
   npm run new-domain -- databases "Databases"
   ```

   This creates `domains/databases/` (`domain.yaml`, an empty `curriculum.yaml`, `glossary.yaml`) and registers it in `domains/registry.yaml` with `research: false`.

2. **Describe it.** Edit `domains/databases/domain.yaml`: description, `rationale` (why this domain, why now) and the tracks that group its topics.

3. **Register sources.** Add a `databases:` block to `research/sources.yaml` with `trusted_hosts` (tiered), `feeds` and `keywords`. Without it, feed discovery is skipped for the domain; candidate selection still works.

4. **Build the baseline curriculum.** Either:
   - by hand or in a Claude Code session, following `research/prompts/init.md`; or
   - commit steps 1 to 3 to `main`, then run the **Research** workflow with `mode` = `init` and the domain id. It opens a pull request with the curriculum and at most three foundation topics.

   Baseline topics do not need `justification`; topics added later do.

5. **Check.** `npm run validate && npm run build`. The domain appears in the site navigation automatically. Planned topics render as planned.

6. **Enable scheduled research.** Set `research: true` in `domains/registry.yaml`. The daily and weekly workflows run for one domain per run: the `domain` input when started manually, otherwise the repository variable `RESEARCH_DOMAIN` (default `networking`). To cover several domains on a schedule, duplicate the caller workflow with a different cron and `domain`, or rotate `RESEARCH_DOMAIN`.

## Adding a content type

1. Add its required sections to `REQUIRED_SECTIONS`, `CITED_SECTIONS` and `WORD_BUDGET` in `scripts/lib/content.mjs`, and a schema under `schemas/` if its frontmatter differs.
2. Teach `loadDomain` where the files live.
3. Add the template to `docs/content-spec.md`.
4. Add a route under `site/src/pages/[domain]/`.
5. Extend `AUTOMATION_ALLOWED` in `scripts/validate.mjs` if automation may write it.
