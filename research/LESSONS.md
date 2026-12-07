# Lessons from reviews of existing content

Binding for every research run and every reviewer, next to `RULES.md`. Each entry is a kind of mistake that a real review of this repository found (see `docs/audits/v1-learning-effectiveness-audit.md`, Appendix A and D), the rule that prevents it, and how it is caught. **When a review, audit or reader report finds a new kind of mistake, add an entry here in the same pull request that fixes it.** An entry is a class of error, not a one-off correction.

Catch column: **code** = a script fails the build or the weekly report; **reviewer** = `research/prompts/review.md` must check it; **author** = the run must self-check before finishing.

| # | Mistake found | Rule | Catch |
|---|---|---|---|
| L1 | Process language presented as evidence ("was verified", "tested on", "confirmed in a lab") with no source. | Write the claim and its source. Describe only what you did in this run, in the report, never in the guide. Output from a real run goes in a labelled block with the command and version. | reviewer |
| L2 | A derived or inferred statement written as if the source said it (for example "worst case", "must expire", "no products named"). | Label derivations "Inference:" or "Derivation:" and say from what. If you cannot name the source sentence, it is an inference. | reviewer, author |
| L3 | Modal strength drift: the RFC says SHOULD, "ought to", "may" or "is recommended", the text says "must" or "requires". | Copy the source's strength. Anchor every must, should, never and recommended claim. | code (anchor), reviewer |
| L4 | Scope drift: one vendor, one OS version or one implementation presented as the protocol or as universal ("Linux does X" written as "TCP does X"; one AWS service's limit applied to a sibling service). | Name the scope in the sentence: product, version, default or configurable. | reviewer |
| L5 | Wrong default or limit, or a limit applied to the wrong thing (for example the NAT gateway 55,000 limit is per unique destination, not per gateway; a TLS 1.3 key-usage limit is per key set, not per connection). | Every number, default and limit gets an anchor quoting the sentence that carries it, and the sentence names what the number applies to. | code (anchor), reviewer |
| L6 | Time-dependent facts stated as permanent (default values, "current" versions, deprecations). | Say "in version X" or "as of <date>" in the text, set `volatility: fast` and a `verify_by` date on the reference. | code (verify_by), author |
| L7 | Wrong standards status: an Experimental or Informational RFC called "the standard" or "required". | State the status when you cite an RFC for behaviour that implementations differ on. | reviewer |
| L8 | Reference `section` values that do not exist in the source (wrong or invented titles, a title from another edition). | Copy the section title from the page you opened. Do not reconstruct it from memory or from a table of contents elsewhere. | code (`check-sections`), author |
| L9 | A fact cited to a page that does not contain it (a nearby page, a summary, or a page that only implies it). | Quote the supporting sentence in an anchor; if you cannot find one on the cited URL, cite the page that has it or drop the claim. | code (anchor), reviewer |
| L10 | Quantifier errors: "at least", "up to", "typically", "always", "never" changed in paraphrase (for example "at least as long as the TTL" for "up to one TTL"). | Paraphrase quantifiers exactly. When unsure, quote. | reviewer |
| L11 | Output samples that disagree with the prose or with the man page (separator, field order, units). | Check each field described in prose against the sample and the man page. Where versions differ, say so or do not describe the field. | reviewer |
| L12 | A "fix" for one phrase leaves the same wording elsewhere (guide vs notes vs glossary vs questions). | Search the repository for the old phrase and the number before finishing, and change every occurrence or list why not. | author |
| L13 | A universal claim ("every", "all", "always", "never") stated without the documented exception (for example "every TLS 1.3 record is application_data" when the handshake uses other types before keys are installed). | Search the source for the exception before writing a universal; if one exists, state it, or scope the claim ("after the handshake"). | reviewer, author |

## Watch-list for new domains (anticipated, not yet found in a review)

These are not numbered L-entries because no review has found them here yet. They are the same classes as L3 to L6 in the form they usually take in a database domain. A reviewer checks them first on a database topic; when one is actually found, promote it to a numbered entry with the finding that proves it.

| Class | Typical form | Rule |
|---|---|---|
| Engine and version scope (L4, L6) | A PostgreSQL behaviour stated for "databases", or a default stated without a major version (`wal_level`, `max_connections`, `autovacuum_*`, `default_toast_compression`, isolation behaviour). | Name the engine and the major version in the sentence. Default values come from the versioned documentation page, never from "current" docs. Set `volatility: fast` for settings whose default changed within the last three majors. |
| Isolation and guarantee wording (L3, L10) | "Postgres prevents phantom reads at REPEATABLE READ"; "ACID" used for a feature that guarantees only part of it; "serializable" meaning snapshot isolation. | Quote the isolation-level table or the sentence that names the anomaly. Copy the SQL-standard level and the engine's actual behaviour separately when they differ. |
| Performance numbers (L5) | "An index makes this 100x faster"; "the planner picks a seq scan under 10% selectivity". | No performance number without the workload, data size, hardware and version in the sentence. Planner behaviour is shown with a labelled `EXPLAIN` output block (L1), not stated as a rule of thumb. |
| Cost model as fact (L2) | Cost units and costs from `EXPLAIN` read as time. | Say that planner costs are relative estimates; anchor the sentence in the planner documentation. |
| Operational advice as universal (L4) | "Always use pgbouncer"; "set `shared_buffers` to 25% of RAM". | Mark as a rule of thumb with its source, or as inference (L2). A tuning figure needs the version and the workload it was given for. |
| Extension or managed-service behaviour (L4) | RDS, Aurora, Cloud SQL or an extension changes a default or a limit. | Say which one. Vendor limits (storage, connections, failover time) are `volatility: fast`. |

## Procedure for an author

Before finishing a run that changed cited wording: for each added or rewritten sentence, find its row above, if any, and check it. List in the report under "Lessons checked" the L-numbers that applied and what you did. If a row did not apply, do not list it.

A reviewer's finding is a lead, not a fact. Before editing for it, find the passage in the raw source text (the cited page downloaded as text, not a summary of it). If the raw text supports the document, leave it and say so; if it does not, fix the document.

## Procedure for a reviewer

Treat the table as the first questions to ask of each claim, not as a complete list. A finding that matches a row is reported with its L-number. A finding that matches no row is reported as "new class", with a one-line description, so it can be added here.

Open the evidence the pipeline pre-fetched (`research/out/sources/`, indexed by `index.json`) and judge from the raw wording. A doubt that rests on a summary, a missing page or ambiguous wording is "suspected", listed apart from the confirmed problems, and never decides the verdict.

## Maintenance

- Add an entry when a review finds a *class* of error that this table would not have caught. Keep the wording short and testable.
- If a catch is only "reviewer", ask whether a script can do it. L8 and part of L3/L5/L9 became code because they were mechanical.
- Remove an entry only when a script makes the mistake impossible, and say so in the commit.
