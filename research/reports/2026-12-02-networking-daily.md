# Research report: networking, daily, 2026-12-02

## Summary

Improved `packet-journey` for the 80/20 structure: added `## The 80/20` to the guide and tightened guide (2969 to under 2200 words) and notes (899 to under 700). No new claims were introduced and no sources were opened, because this run only restructured and cut claims the documents already make and cite. The feeds had no new relevant items, and no error in existing content was identified, so the top-ranked improve candidate was taken.

## Decision

| Candidate | Kind | Decision | Reason |
|---|---|---|---|
| packet-journey | improve | done | Top-ranked candidate (missing 80/20, over both word budgets) |
| ip-addressing, udp, tcp, dns, http, others | improve | deferred | Same gap; one unit of work per run |
| new-items | case-study | rejected | `new-items.json` was empty |

## Changes

- `domains/networking/topics/packet-journey/guide.md`: added `## The 80/20` after "Why it matters", built from claims already made in the guide. Tightened prose in nearly every section. Removed the encapsulation ASCII diagram (its content is now one sentence), the per-device table in Step 5 (duplicated by the device paragraphs below it), the L1 row and TCP/IP-layer column of the layers table, the `curl -sv` annotated event block and the per-stage timing table (replaced by one sentence of arithmetic from the same captured timings). Failure-mode rows, troubleshooting steps and every reference were kept. `updated` set to 2026-12-02.
- `domains/networking/topics/packet-journey/notes.md`: compressed the device table into one cited paragraph, shortened bullets, and dropped two lines that repeated the guide (NAT checksum misconception, DNS-as-packet implication). `updated` set to 2026-12-02.

## Sources used

None opened this run. All citations are unchanged from the previous run and were not re-verified.

## Rejected or inaccessible sources

None.

## Contradictions and uncertainty

None found. Because no sources were re-opened, wording that was compressed (for example "Unit names follow RFC 1122", "IP is best effort: datagrams may be damaged, duplicated, reordered or lost") should be spot-checked against the existing references.

## Curriculum proposals

None.

## For the reviewer

- The guide's `## The 80/20` bullets restate cited body claims. Check each against the body.
- The "Unit names follow RFC 1122" sentence in the layers section is a compression of the earlier wording and still rests on `[@rfc1122]`.
- The timing paragraph now says TCP took about 4 ms and TLS about 10 ms, derived from the 2026-11-30 capture values still shown in the code block (13.9 - 9.6; 23.7 - 13.9).
- The `curl -sv` annotated output block was removed. The `curl -v` stage line list in prose is a summary of it.
