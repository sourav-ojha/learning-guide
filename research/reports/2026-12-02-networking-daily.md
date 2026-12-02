# Research report: networking, daily, 2026-12-02

## Summary

Improved `ip-addressing`: added the missing `## The 80/20` section to the guide and tightened guide and notes to their word budgets. This was the top-ranked unblocked candidate (tied at 79 with five others; the list order was followed). `new-items.json` held no new items. No new claims were introduced and no sources were opened, so each added sentence restates a claim the document already made and cited.

## Decision

| Candidate | Kind | Decision | Reason |
|---|---|---|---|
| ip-addressing | improve | done | First in candidates.json; missing 80/20, guide 3008 and notes 882 words over budget |
| udp, tcp, dns, http, tls, ip-routing, sockets-ports | improve | deferred | Same defect, one unit of work per run |
| troubleshooting-method | develop | deferred | Improve candidates rank higher |

## Changes

- `domains/networking/topics/ip-addressing/guide.md`: new `## The 80/20` after "Why it matters" (five points and a `Defer:` line, each restating an existing cited claim). Cut: three of five worked calculations, the "Seeing the on-link decision" illustrative block, most of the address-plan tier table (kept organisation, VPC and AZ levels plus one tier example), the ranges table's redundant range column and merged RFC 1918 rows, and repetition in Trade-offs, Troubleshooting, Related topics and the on-link section. All failure-mode rows and all references are kept. `updated` set to 2026-12-02.
- `domains/networking/topics/ip-addressing/notes.md`: tightened (removed the worked example, the overlap-test bullet, loopback and reserved fact rows, the debugging bullet and some terminology rows). `updated` set to 2026-12-02.
- The Python one-liner output in the guide was re-run in this session and matches.

## Sources used

None newly opened; no citation was added or changed.

## Rejected or inaccessible sources

None.

## Contradictions and uncertainty

None found. Because sources were not reopened, some tightened wording (for example "RFC 1918 routes must not be advertised between enterprises" and the merged private-range row) rests on the earlier run's reading of the same sources.

## Curriculum proposals

None.

## For the reviewer

- The new 80/20 bullets against the body: AWS five reserved addresses and non-resizable block, host-prefix on-link decision [@rfc1122].
- Condensed "Private and shared" paragraph (RFC 1918, RFC 6598, AWS additional CIDR).
- Removed content: confirm that dropping the "Seeing the on-link decision" example and the AZ tier table loses no evidence. The `ip route get` output was illustrative and not a capture.
- Notes lost the loopback fact row; the loopback claim remains in the guide ranges table [@rfc1122].
