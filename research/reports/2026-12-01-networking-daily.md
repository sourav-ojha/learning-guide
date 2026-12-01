# Research report: networking, daily, 2026-12-01

## Summary

Developed the top-ranked planned topic, `ip-routing` (score 79.5, essential, prerequisite of 19 topics): wrote `notes.md` and `guide.md`, set status to `draft`, and added three glossary terms. No new feed item outranked it; none reported an error in existing content.

## Decision

| Candidate | Kind | Decision | Reason |
|---|---|---|---|
| ip-routing | develop | done | Highest score, prerequisite `ip-addressing` is draft |
| troubleshooting-method, connection-management | develop | deferred | Lower score |
| Feed: RFC 10076 (ULA address selection), RFC 10102 (RPKI states in BGP) | case-study / improve | deferred | Relate to the `ipv6` and `bgp` topics, which are not yet developed |
| Feed: Cloudflare PQ post, APNIC TSN, RFC 10084, RFC 10068 | n/a | rejected | Not relevant to a developed topic today |

## Changes

- `domains/networking/topics/ip-routing/notes.md`, `guide.md`: new, cover all four objectives (route-table reading and longest-prefix match, forwarding versus routing, asymmetric routing and stateful devices, diagnosis with `ip route get`, traceroute and cloud route tables).
- `domains/networking/curriculum.yaml`: `ip-routing` status `planned` to `draft`.
- `domains/networking/glossary.yaml`: added `longest-prefix-match`, `asymmetric-routing`, `reverse-path-filtering`.

## Sources used

| Source | Tier | Opened | Supports |
|---|---|---|---|
| RFC 1812 (2.2.5.2, 5.2.1, 5.2.2, 5.2.4, 5.2.7.1) | 1 | yes | Longest match, forwarding steps, Destination Unreachable |
| RFC 791 section 3.1 | 1 | yes | TTL semantics |
| ip-route(8), man7.org | 2 | yes | Route types, `ip route get` |
| Linux kernel ip-sysctl | 2 | yes | `rp_filter`, `ip_forward` |
| traceroute(8), man7.org | 2 | yes | TTL probing, defaults, annotations |
| AWS VPC route priority, route concepts, route options | 2 | yes | AWS priority order, local route, appliance routing |
| AWS Transit Gateway how it works | 2 | yes | Appliance mode and AZ flow symmetry |

Command output in the guide was captured on the run host (`ip route`, `ip route get`), trimmed as noted in the text.

## Rejected or inaccessible sources

None rejected. The WebFetch tool returns summaries of large pages, so quotes were taken from its extraction; RFC 1812 section 5.3.1 (TTL) was not located in the portion read, so TTL is cited to RFC 791 and traceroute(8) instead.

## Contradictions and uncertainty

No contradictions found. Left out because not verified this run: RFC 1122 3.3.1 host routing text, ECMP behaviour, the meaning of `metric` and how Linux breaks equal-prefix ties (the man page does not say). The "Azure-style" label on the captured host is my inference from the addresses.

## Curriculum proposals

None.

## For the reviewer

- The AWS priority order (longest prefix, static, prefix list, propagated: Direct Connect BGP, VPN static, VPN BGP) against the route-priority page.
- Transit gateway appliance-mode statements against the Transit Gateway page.
- `rp_filter` mode semantics and the "recommends loose mode for asymmetric routing" sentence against ip-sysctl.
- RFC 1812 citations in notes ("Core ideas", "No route") were read through a tool's extraction, not the full RFC text.
