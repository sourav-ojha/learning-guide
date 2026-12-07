# Research report: databases, daily, 2026-12-07

## Summary

No content changed. `research/out/candidates.json` is empty for databases: `domains/registry.yaml` limits automation for this domain to `improve` and `verify` candidates, and none exist (the three draft topics raise no structural warnings, and no reference is past `verify_by`). The remaining planned topics are written as reviewed vertical slices, not by the daily run. No feed item outranks that.

## Decision

| Candidate | Kind | Decision | Reason |
|---|---|---|---|
| (none in candidates.json) | improve / verify | deferred | No candidates of an allowed kind |
| explain-and-query-plans and other planned topics | develop | rejected | Registry restricts this domain to improve/verify |
| 10 feed items (see below) | case-study / error | rejected | None bears on a developed topic |

## Changes

None. Only this report was written.

## Sources used

None opened. No cited wording was changed.

## Rejected or inaccessible sources

Feed items triaged from title and summary only, not opened: Pgpool-II 4.8 beta1, HypoPG 1.4.6, pg_dbms_job v2.1, HOW 2027 CFP, pgBadger 13.4, IvorySQL 6.0, pg_kpart 2.0, pg-cve-mcp 2.0.1, POSETTE 2027 CFP, HighAvailabilityData 1.1. They are tool or extension releases and event announcements, not primary evidence about the developed topics (SQL model, PostgreSQL architecture, transactions and ACID). None carried a `retry` flag.

## Contradictions and uncertainty

None found. Because nothing was opened, this run did not re-check existing claims.

## Curriculum proposals

None.

## Lessons checked

None applied; no sentence was added or changed.

## For the reviewer

Confirm in `domains/registry.yaml` that `research_kinds: [improve, verify]` for databases is intended, since it leaves the daily run with nothing to do until a draft topic raises an improve or verify candidate.
