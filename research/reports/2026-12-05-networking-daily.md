# Research report: networking, daily, 2026-12-05

## Summary

Improved `ip-routing` (top unblocked candidate; the feed items were an RPKI mirror announcement and two unrelated RFCs, none outranking it). Added `## The 80/20` to the guide and brought the notes under the 700-word budget by deleting only. Validation: 0 errors, no warnings on these files.

## Decision

| Candidate | Kind | Decision | Reason |
|---|---|---|---|
| ip-routing | improve | done | Smallest of the 80/20 candidates; cheap to do with every source opened |
| tcp, dns, http, tls, udp | improve | deferred | Guides 700+ words over budget; need larger condensing work |
| new-items (APNIC RPKI mirror, RFC 10099, RFC 10088) | case-study | rejected | Not triaged as outranking; no relevant developed topic gap |

## Changes

- `ip-routing/guide.md`: new `## The 80/20` between "Why it matters" and "How it works". Built from claims the guide already cites. `updated` set to 2026-12-05.
- `ip-routing/notes.md`: deleted the ASCII lookup diagram (the guide has an equivalent example), four glossary-linked terminology rows (next hop, on-link, TTL, asymmetric routing; the glossary keeps them), the Default route row, and two uncited sentences. No cited wording was rewritten. 764 -> under 700 words. `updated` set to 2026-12-05.
- No `accessed` dates changed: the references already carried 2026-12-01 and I did not edit the reference blocks.

## Sources used

| Source | Tier | Opened | Supports |
|---|---|---|---|
| Linux kernel IP Sysctl, https://docs.kernel.org/networking/ip-sysctl.html | 2 | yes (first 100000 chars) | recommendation of loose rp_filter for asymmetric routing |
| AWS Transit Gateway, how it works | 2 | yes | appliance mode; traffic stays in originating AZ without it |
| AWS VPC route priority | 2 | yes | longest prefix; static beats propagated for identical destination; more specific wins regardless |
| RFC 1812 | 1 | yes (first 100000 chars) | longest matching prefix sentence in 2.2.5.2 |
| ip-route(8) man page | 2 | yes | `ip route get`: "no packets are actually sent" |

## Rejected or inaccessible sources

None. The RFC 1812 Destination Unreachable section was beyond the fetched range; I did not use it in the new text.

## Contradictions and uncertainty

None found.

## Curriculum proposals

None.

## Lessons checked

- L2: the "missing return route" bullet is labelled Inference.
- L3/L10: "recommends" and "static beats propagated for the identical destination" copy the sources' strength.
- L4: the AWS and Linux scope is named in each bullet.

## For the reviewer

1. The AWS tie-break bullet: "a more specific route wins regardless" (route-tables-priority, prefix-list section).
2. Notes deletions: confirm no cited claim was lost (glossary terms next-hop, on-link, ttl-ip, asymmetric-routing still exist).
