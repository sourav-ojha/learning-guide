# Research report: networking, weekly review, 2026-12-13

## Summary

Review run; no content, curriculum or glossary files were changed. Missing anchors, missing section titles, dead references and references past `verify_by` are all empty for networking. One real finding: RFC 8446 (TLS 1.3), cited by many networking documents, was obsoleted by RFC 9846 (July 2026). Updating it means re-checking every quote and section number against the new text, so it is proposed here, not done.

## Decision

| Candidate | Kind | Decision | Reason |
|---|---|---|---|
| Check outputs (anchors, sections, references) | improve | done | `missing`, `stale` and `dead` are empty. The 33 unverifiable anchors are all the two NIST PDFs (SP 800-41r1, SP 800-207), as in the 2026-12-06 report. |
| Superseded-RFC scan | improve | done | Looked up `obsoleted_by` in the RFC Editor JSON for the RFCs I judged most likely to have been replaced (7766, 5246, 7323, 6890, 6298, 4291, 3704, 6056, 4821, 1812, 8446). RFC 8446 and RFC 5246 are obsoleted by RFC 9846. The others are not obsoleted. |
| Move TLS references from RFC 8446 to RFC 9846 | improve | deferred | Needs every anchor and section re-read in RFC 9846; too large for a "small, safe correction". |
| New topics, reordering | new-topic | rejected | No gap found that passes RULES.md section 5. |

## Changes

None.

## Sources used

| Source | Tier | Opened | Supports |
|---|---|---|---|
| RFC Editor metadata, https://www.rfc-editor.org/rfc/rfc9846.json and rfc8446.json | 1 | yes | RFC 9846 "The Transport Layer Security (TLS) Protocol Version 1.3", July 2026, obsoletes RFC 5077, 5246, 6961, 7627, 8422 and 8446. RFC 8446 lists `obsoleted_by: RFC9846`. |
| RFC Editor metadata for rfc5246, 7766, 7323, 6890, 6298, 4291, 3704, 6056, 4821, 1812 (`.json`) | 1 | yes | `obsoleted_by` fields, as above. RFC 5246 is obsoleted by RFC 8446 and RFC 9846. |

I read only the metadata, not the body of RFC 9846.

## Rejected or inaccessible sources

- The two NIST PDFs (`nistspecialpublication800-41r1.pdf`, `NIST.SP.800-207.pdf`): the checker cannot read `application/pdf`; not opened by me. Their anchors and section titles remain unconfirmed by automation (same as the previous weekly report).

## Contradictions and uncertainty

- **RFC 8446 is obsoleted (important).** Documents that cite `rfc8446` (found in many files under `domains/networking`, including `tls/guide.md`, `tls/notes.md` and `tls/deep-dive.md`) state "RFC 8446, a Standards Track specification". The citation is no longer the current specification. Whether any quoted claim changed in RFC 9846 is unknown; I did not read its text. The same applies to the `tls/deep-dive.md` sentence "Everything below comes from RFC 8446", which is also on the claim-coverage list.
- **RFC 5246 (TLS 1.2)** is listed as obsoleted by 8446/9846, yet it is still the document that defines TLS 1.2 behaviour as cited for the round-trip comparison in `tls/guide.md` and `tls/notes.md`. Inference: the citation is still usable if the text says "TLS 1.2 as specified in RFC 5246", with its status stated (L7). I did not check how RFC 9846 treats TLS 1.2.
- `claim-coverage.json` lists 50 sentences with no matching anchor out of 719 (heuristic). Clusters: `ip-addressing/guide.md` (5, mostly table rows with IANA/RFC cites), `firewalls-segmentation/guide.md` (4, all cited to the unreadable NIST PDF), `tls/deep-dive.md` (4). I did not touch those documents, so I did not reword them.
- Candidates list flags `packet-analysis` ("MUST" next to RFC 9293 with no anchor containing it) and `vpn-tunneling` ("SHOULD" next to RFC 4301). These are L3 risks: not checked this run.
- All networking documents have `updated` dates between 2026-11-30 and 2026-12-08, so there is no stale document to re-read; I did not re-verify document content beyond the RFC status scan. The scan covered a subset of the ~100 RFCs cited, chosen by my own judgement; others could be obsoleted too. A full pass over every cited RFC id against the RFC Editor index is worth automating.

## Curriculum proposals

- **Proposal (human):** migrate TLS 1.3 citations from RFC 8446 to RFC 9846. Re-open RFC 9846, re-quote each anchor, update section titles and numbers, then check the `tls` topic's `reviewed` status before editing. If the topic is reviewed, the change is a sourced factual correction and the reviewer needs the list.
- **Proposal (code):** add an `obsoleted_by` check against the RFC Editor JSON to the weekly checks so this is caught mechanically (L6/L7).
- No new topics. Order unchanged; the `candidates.json` order (tls deep-dive improvement, `mtls` thin guide, etc.) still fits. Note that the `tls` improve candidate overlaps with the migration above, so do them together.
- Importance and difficulty: no evidence to change.

## Lessons checked

None applied; no text was added or changed. The finding is an instance of L6/L7 (status and currency of a cited RFC).

## For the reviewer

- Open RFC 9846 and confirm it obsoletes RFC 8446 (the RFC Editor metadata says so) and decide the migration plan.
- Open the NIST SP 800-41r1 and SP 800-207 PDFs and check the quoted anchors and section titles by hand.
- Check the `packet-analysis` MUST and `vpn-tunneling` SHOULD wording against RFC 9293 and RFC 4301.

## Validation

`npm run validate`: 0 errors, 6 warnings. Four are the stale `cisa-ta14-017a` baseline entries (a human must remove them; automation may not edit `anchor-baseline.json`). Two are the MUST/SHOULD anchor-strength warnings for `packet-analysis` (RFC 9293) and `vpn-tunneling` (RFC 4301) listed above.
