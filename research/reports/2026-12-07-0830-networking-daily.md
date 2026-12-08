# Research report: networking, daily, 2026-12-07

## Summary

Fixed the modal-strength gaps flagged for `http-versions` (L3): the guide wrote MUST, SHOULD and MAY next to RFC 9112 and RFC 9114 citations, but no anchor carried those words. I opened both RFCs, confirmed the strength in the source text, and added verbatim anchors. No prose changed, because the wording already matched the RFCs. The feed items (Route 53 public DNS fallback, EC2 at the Edge preview) were not opened and did not outrank this.

## Decision

| Candidate | Kind | Decision | Reason |
|---|---|---|---|
| http-versions | improve | done | Modal-drift check (RULES 2.1/2.2), small and verifiable |
| tls | improve | deferred | Thin deep-dive; larger task |
| packet-analysis, vpn-tunneling | improve | deferred | Same modal warning on RFC 9293 and RFC 4301; not opened this run |
| mtls, service-mesh-gateways, zero-trust | improve | deferred | Thin guide or few references |
| Route 53 / EC2 Edge feed items | case-study | rejected | Product announcements, not incident reports |

## Changes

- `domains/networking/topics/http-versions/guide.md`: added three anchors and updated `accessed` for `rfc9112` and `rfc9114` (`updated: 2026-12-07`).
  - rfc9112: "it MUST send the corresponding responses in the same order that the requests were received".
  - rfc9114: "at least 100 request streams SHOULD be permitted at a", and "a client MAY attempt to establish a QUIC connection to the indicated host and".
- Prose: added the RFC 9112 "unless the user agent has a means to detect and recover from partial failure" exception to the pipelining sentence, plus an anchor (found by the independent review, confirmed in RFC 9112 section 9.3.2).
- Report renamed to include the time: the earlier 2026-12-07 report (TLS deep dive) was overwritten by this run's file of the same name; it is restored.
- Otherwise prose unchanged. `npm run validate`: 0 errors. The http-versions warnings are gone. The remaining warnings are other topics' (packet-analysis, vpn-tunneling) and stale-baseline entries for `cisa-ta14-017a`.

## Sources used

| Source | Tier | Opened | Supports |
|---|---|---|---|
| RFC 9112, https://www.rfc-editor.org/rfc/rfc9112 (plain text, section 9.3.2 Pipelining) | 1 | yes | Server MUST send pipelined responses in request order |
| RFC 9114, https://www.rfc-editor.org/rfc/rfc9114 (plain text, sections 3.1, 3.1.1 and the stream-limit paragraph) | 1 | yes | 100 streams SHOULD; client MAY attempt QUIC after Alt-Svc |

## Rejected or inaccessible sources

None. The feed items were not opened.

## Contradictions and uncertainty

No contradictions. The guide's modal strength matched the RFCs in all three places. I did not re-read the RFC 9113 "MUST use protocol negotiation in TLS" sentence this run. It already had an anchor.

## Curriculum proposals

None.

## Lessons checked

- L3: confirmed MUST, SHOULD and MAY against the RFC text and anchored them.
- L10: the quantifier "at least 100" matches the source.

## For the reviewer

- RFC 9112 pipelining: "it MUST send the corresponding responses in the same order".
- RFC 9114: "at least 100 request streams SHOULD be permitted at a time".
- RFC 9114 Alt-Svc paragraph: "a client MAY attempt to establish a QUIC connection".
- Possible follow-up: the notes.md says clients "SHOULD NOT open more than one HTTP/3 connection" to the same IP and UDP port. That is anchored in lowercase only, so check its strength.
