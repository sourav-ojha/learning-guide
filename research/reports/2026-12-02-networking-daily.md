# Research report: networking, daily, 2026-12-02

## Summary

Improved `ip-addressing`: added the missing `## The 80/20` section to the guide and tightened guide and notes to their word budgets. This was the top-ranked unblocked candidate (tied at 79 with five others; the list order was followed). `new-items.json` held no new items. Review follow-up on 2026-12-02: the sources behind the flagged claims were re-opened and the wording corrected (see "Review follow-up").

## Decision

| Candidate | Kind | Decision | Reason |
|---|---|---|---|
| ip-addressing | improve | done | First in candidates.json; missing 80/20, guide 3008 and notes 882 words over budget |
| udp, tcp, dns, http, tls, ip-routing, sockets-ports | improve | deferred | Same defect, one unit of work per run |
| troubleshooting-method | develop | deferred | Improve candidates rank higher |

## Changes

- `domains/networking/topics/ip-addressing/guide.md`: new `## The 80/20` after "Why it matters" (five points and a `Defer:` line, each restating an existing cited claim). Cut: three of five worked calculations, the "Seeing the on-link decision" illustrative block, most of the address-plan tier table (kept organisation, VPC and AZ levels plus one tier example), the ranges table's redundant range column and merged RFC 1918 rows, and repetition in Trade-offs, Troubleshooting, Related topics and the on-link section. All failure-mode rows and all references are kept. `updated` set to 2026-12-02.
- `domains/networking/topics/ip-addressing/notes.md`: tightened (removed the worked example, the overlap-test bullet, loopback and reserved fact rows, the debugging bullet and some terminology rows). `updated` set to 2026-12-02.
- The Python check block was removed from the guide in the review follow-up (the worked examples are plain text).

## Sources used

Original run: none opened. Review follow-up: RFC 1122, RFC 1112 (added), RFC 5771, RFC 4632, RFC 1918 and the AWS VPC CIDR page were opened; their `accessed` dates are 2026-12-02.

## Rejected or inaccessible sources

None.

## Contradictions and uncertainty

The original run did not reopen sources, so some tightened wording rested on the earlier run's reading. The follow-up checked it against the RFC text.

## Curriculum proposals

None.

## For the reviewer

- The new 80/20 bullets against the body: AWS five reserved addresses and non-resizable block, host-prefix on-link decision [@rfc1122].
- Condensed "Private and shared" paragraph (RFC 1918, RFC 6598, AWS additional CIDR).
- Removed content: confirm that dropping the "Seeing the on-link decision" example and the AZ tier table loses no evidence. The `ip route get` output was illustrative and not a capture.
- Notes lost the loopback fact row; the loopback claim remains in the guide ranges table [@rfc1122].

## Review follow-up (same day, UTC)

Checked against the primary text (raw RFC text; the AWS page through a fetch tool):

- Multicast "never a host's own address" was cited to RFC 5771, which does not say it. RFC 1112 does say a host group address must never be a source address; reworded to "never a source address" and RFC 1112 added.
- "Disjoint or nested" is a consequence of alignment, not a statement in RFC 4632; the text now says so.
- RFC 1122 3.3.1.1 confirms the on-link rule (masked destination equals masked source: direct; otherwise a gateway). It says nothing on a too-long mask or when a Redirect is sent (3.2.2.2 says only gateways send them); "usually invisible" is now labelled practical experience.
- AWS: "Some AWS services use the 172.17.0.0/16 CIDR range... To avoid conflicts, don't use this range"; the text now gives the reason (Cloud9, SageMaker AI).
- RFC 1918 section 5 does recommend choosing randomly from the private pool; that claim stands.
- The RFC 1112 `section` field first said "4" (written from memory); it is section 6, "Sending Multicast IP Datagrams", and was corrected after the second review. Dates are UTC; the first follow-up draft used the local date (2026-12-03), which the reviewer rightly flagged as a future date.
- Not re-checked: RFC 6890, RFC 791, RFC 3021, RFC 3927, RFC 6598, `man-ip-route`, the Docker page. Their `accessed` dates are unchanged.
- Word budgets: the validator reports no budget warning for either document.
- RFC 6890 names the attribute "Global" (forwardable beyond an administrative domain); the guide now uses that term. RFC 6598 section 4 supports the non-overlapping CGN rationale.
- Docker shadowing and the Linux connected-route layout are now labelled as inference or practice, not cited statements.
- Still carrying `accessed: 2026-11-30` (opened in earlier runs, not this one): RFC 791, 3021, 3927, 6598, 6890, IANA, `man-ip-route`, Docker, AWS subnet, EC2 and peering pages.
- RFC 1918 section 3 wording applied exactly (no propagation on inter-enterprise links; ISPs expected to filter). `ip -br addr` is labelled common tool usage; the 2^(32−N) formula is labelled as following from the bit count.
