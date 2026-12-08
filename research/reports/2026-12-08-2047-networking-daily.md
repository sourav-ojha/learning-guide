# Research report: networking, daily, 2026-12-08

## Summary

Fixed a modal-strength mismatch in `packet-analysis/guide.md`. It said "the sender MUST probe the closed window". RFC 9293 section 3.8.6.1 says "Probing of zero (offered) windows MUST be supported" (MUST-36). The MUST is now scoped to support for probing, and an anchor was added. The feed items were not relevant enough to outrank this fix.

## Decision

| Candidate | Kind | Decision | Reason |
|---|---|---|---|
| packet-analysis | improve | done | Strength drift (L3) flagged by the validator; a cheap and certain fix |
| tls (deep dive has one reference) | improve | deferred | Larger job; the next run can take it |
| vpn-tunneling | improve | deferred | Same class of SHOULD/anchor warning, not yet checked against RFC 4301 |
| New feed items | case-study | deferred | None clearly outranks the above (NTP at IETF 127 is a lead only) |

## Changes

- `domains/networking/topics/packet-analysis/guide.md`: reworded the zero-window bullet. It now reads "implementations MUST support probing of zero windows; the sender SHOULD send the first probe after the retransmission timeout and SHOULD increase the interval exponentially". Added the anchor for the MUST on `rfc9293`. Set `accessed` for `rfc9293` and `updated` to 2026-12-08. The notes use only SHOULD, which the existing anchors cover, so I left them unchanged.

## Sources used

| Source | Tier | Opened | Supports |
|---|---|---|---|
| RFC 9293, https://www.rfc-editor.org/rfc/rfc9293 (plain text, section 3.8.6.1) | 1 | yes | MUST-36 on zero-window probing support; SHLD-29 and SHLD-30 on probe timing |

## Rejected or inaccessible sources

None.

## Contradictions and uncertainty

The guide said the sender MUST probe. The RFC says probing MUST be supported, and that the sender "must regularly transmit" in prose. The RFC's numbered requirement concerns support, so I used that wording. The `accessed` date on the other `rfc9293` anchors was refreshed because I re-read the same section.

## Curriculum proposals

None.

## Lessons checked

- L3: copied the RFC's MUST (support) and SHOULD (timing) strengths and added an anchor.
- L12: searched the topic for the old phrase; no other occurrence.

## For the reviewer

- Check that the MUST-36 sentence in RFC 9293 section 3.8.6.1 matches the new anchor and the reworded bullet.
- The vpn-tunneling SHOULD warning remains open.
