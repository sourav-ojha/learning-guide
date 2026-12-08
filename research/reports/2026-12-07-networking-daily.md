# Research report: networking, daily, 2026-12-07

## Summary

Added `domains/networking/topics/tls/deep-dive.md` (TLS 1.3 key schedule, record protection, KeyUpdate, and 0-RTT anti-replay mechanisms), the top-ranked candidate (expected material "deep-dive" missing for `tls`). Nothing in the feed outranked it: the three new items (APNIC RPKI mirror, RFC 10099, RFC 10088) are not errors or incident reports for a developed topic.

## Decision

| Candidate | Kind | Decision | Reason |
|---|---|---|---|
| tls deep-dive | complete | done | Top-scored; guide defers key schedule and replay-defence detail |
| troubleshooting-method, load-balancing, nat case studies | complete | deferred | Lower score; need incident sources |
| new-items (APNIC, RFC 10099, RFC 10088) | feed | rejected | Not relevant to a developed topic's gap |

## Changes

- `domains/networking/topics/tls/deep-dive.md` (new, one reference, 16 anchors). Covers key schedule, record nonce/padding/usage limits, KeyUpdate, ticket age and binders, and the three RFC 8446 section 8 anti-replay mechanisms. Curriculum already lists `deep-dive` in `expected_material`; status unchanged (`draft`). No glossary terms added.
- The guide and notes were not edited.

## Sources used

| Source | Tier | Opened | Supports |
|---|---|---|---|
| RFC 8446 (plain text, sections 2.3, 4.2.10, 4.2.11.x, 4.6.3, 5.2-5.5, 7.1-7.3, 8.1-8.3) https://www.rfc-editor.org/rfc/rfc8446 | 1 | yes | Entire deep dive |

## Rejected or inaccessible sources

None. Feed items were triaged by title and summary only and not opened.

## Contradictions and uncertainty

None found against existing content. Client behaviour after 0-RTT rejection and RFC 9001/QUIC specifics were not read and are not claimed. Statements not in the RFC are labelled "Inference".

## Curriculum proposals

None.

## Lessons checked

- L2: derivations (forward-secrecy reliance on ephemeral key deletion, ~400 GB figure, replay-per-node incident scenario, key-mismatch on tampering) are labelled as inference or derivation.
- L3/L10: SHOULD/MUST wording copied from the RFC and anchored; 0-RTT "at most once per instance" stated as MUST, further limiting as SHOULD.
- L4: scope stated as TLS 1.3 per RFC 8446; library behaviour on automatic KeyUpdate explicitly left implementation-specific.
- L5: record limit (2^24.5 records for AES-GCM) anchored, applied to "a given connection".

## For the reviewer

1. Key schedule diagram vs RFC 8446 section 7.1 (transcript slices per secret; "res binder"/"ext binder").
2. Section 8.2 claims: key the replay cache on validated binder or `ClientHello.random`; per-zone behaviour; restart SHOULD.
3. Section 8.3: "order of ten seconds" window and "insufficient alone".
4. The ~400 GB arithmetic (2^24.5 × 2^14 bytes), labelled as derivation.
5. The "outer record type is application_data for everything" bullet (ignores the optional dummy ChangeCipherSpec and the cleartext hello records; check wording).
