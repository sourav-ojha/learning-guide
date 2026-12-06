# Research report: networking, weekly review, 2026-12-06

## Summary

Review run; no content, curriculum or glossary files were changed. The check outputs show no missing anchors, no missing section titles, no dead references and no references past `verify_by`. The only open items are sources the checker cannot read (PDFs, one 403 page). The next most valuable work is still the "complete" and "improve" candidates already ranked in `candidates.json`.

## Decision

| Candidate | Kind | Decision | Reason |
|---|---|---|---|
| Anchors and sections check outputs | improve | done | `missing` and `stale` are empty. 44 unverifiable anchors across 4 URLs (below). |
| HAProxy PROXY protocol anchors (proxies) | improve | done | The checker timed out (ETIMEDOUT). I fetched the page (HTTP 200) and both quotes and both section titles are on it. No change needed. |
| NIST SP 800-41r1 and SP 800-207 PDFs | improve | deferred | The checker cannot read `application/pdf`. Not in `anchor-baseline.json`. Needs a human or a PDF-capable check. |
| `wiki.wireshark.org/TLS` (packet-analysis) | improve | deferred | HTTP 403 to automation; section "Decryption" cannot be confirmed. Not in the baseline. Needs a human spot-check. |
| Superseded-RFC scan | improve | done | See below; nothing superseded found. |
| New topics, reordering | new-topic | rejected | No gap found that passes RULES.md section 5. |

## Changes

None.

## Sources used

| Source | Tier | Opened | Supports |
|---|---|---|---|
| HAProxy PROXY protocol spec, https://www.haproxy.org/download/1.8/doc/proxy-protocol.txt | 1 (project's own spec) | yes | Both quotes in `proxies` anchors (MUST be configured to only receive the protocol; SHOULD ensure proper access filtering) and the section titles "Security considerations" and "2.1. Human-readable header format (Version 1)" |

## Rejected or inaccessible sources

- `https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-41r1.pdf` (firewalls-segmentation) and `https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-207.pdf` (zero-trust): the checker reports `unsupported content-type application/pdf`. I did not open them, so these claims and sections are unconfirmed in this run.
- `https://wiki.wireshark.org/TLS` (packet-analysis): HTTP 403 to automation. I did not look for a replacement URL.

## Contradictions and uncertainty

- Document dates: every networking document has `updated` between 2026-11-30 and 2026-12-05, so there is no old document to re-read. I did not re-verify the content of any of them beyond the HAProxy check.
- RFC status: I listed the RFC URLs cited under `domains/networking` and looked for RFCs I know to have been obsoleted (2616, 7230-7235, 7540, 6125, 793). The only matches were RFC 6125 and 793, which appear as cited-by-id text only where 9525 and 9293 are the references. This was a scan of identifiers against my own knowledge, not a lookup in the RFC index, so it could miss a recent obsoletion.
- `claim-coverage.json` lists 41 risky sentences with no matching anchor out of 661 (heuristic). The largest clusters are `firewalls-segmentation/guide.md` (4, all cited to the unreadable NIST PDF, so their anchors cannot be matched) and `ip-addressing/guide.md` (3, Docker default pools). I did not touch those documents, so I did not reword them.

## Curriculum proposals

- None for new topics.
- Order: unchanged. Fundamentals precede cloud and security topics, and the 48 topics all have draft material. The `candidates.json` order (tls deep dive, troubleshooting-method case study, load-balancing deep dive) still looks right for production reasoning.
- Importance: `troubleshooting-method` and `timeouts-retries` are `essential` while `network-observability` is `good-to-know`. I have no evidence to change that, so I'm only noting it for the human.

## Lessons checked

None applied; no text was added or changed.

## For the reviewer

- Open the NIST SP 800-41r1 and SP 800-207 PDFs and check the quoted anchors and section titles by hand, since automation never has.
- Open the Wireshark TLS wiki page in a browser and confirm a "Decryption" section still exists.
- Check the Docker default address pool wording in `ip-addressing` against Docker's networking docs (the coverage hint flags 3 sentences).

## Validation

`npm run validate`: 0 errors, 4 warnings. All four say the `anchor-baseline.json` entry for `cisa-ta14-017a` (ddos-mitigation and network-attacks, guide and notes) is stale because the reference is now anchored or no longer cited next to a claim. Rules forbid automation from editing the baseline, so a human should delete those entries.
