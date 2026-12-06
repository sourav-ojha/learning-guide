---
domain: networking
topic: bgp
type: notes
title: BGP and internet routing
updated: 2026-12-02
references:
  - id: rfc4271
    title: "RFC 4271: A Border Gateway Protocol 4 (BGP-4)"
    url: https://www.rfc-editor.org/rfc/rfc4271
    org: IETF
    author: Y. Rekhter (Ed.), T. Li (Ed.), S. Hares (Ed.)
    published: 2006-01
    accessed: 2026-12-02
    section: "3.1 Routes: Advertisement and Storage; 5.1.2 AS_PATH; 9.1.2 Phase 2: Route Selection"
    kind: spec
    anchors:
      - quote: "BGP listens on TCP port 179."
        supports: "BGP sessions use TCP port 179"
      - quote: "The Hold Time MUST be either zero or at least three seconds."
        supports: "Hold time is zero or at least 3 s"
      - quote: "A reasonable maximum time between KEEPALIVE messages would be one third of the Hold Time interval."
        supports: "KEEPALIVE interval: a reasonable maximum is one third of hold time"
      - quote: "the BGP speaker connection can be closed, which implicitly removes all routes"
        supports: "closing a session removes every route learned over it"
      - quote: "the local system prepends its own AS number as the last element of the sequence"
        supports: "AS prepended to AS_PATH when advertising to an external peer"
      - quote: "the BGP route should be excluded from the Phase 2 decision function"
        supports: "routes whose AS_PATH contains the local AS should be excluded"
      - quote: "Remove from consideration all routes that are not tied for having the smallest number of AS numbers present in their AS_PATH"
        supports: "after degree of preference, fewest ASes in AS_PATH wins tie-break"
  - id: rfc6811
    title: "RFC 6811: BGP Prefix Origin Validation"
    url: https://www.rfc-editor.org/rfc/rfc6811
    org: IETF
    author: P. Mohapatra, K. Scudder, D. Ward, R. Bush, R. Austein
    published: 2013-01
    accessed: 2026-12-02
    section: "2 Prefix-to-AS Mapping; 6 Security Considerations"
    kind: spec
    anchors:
      - quote: "Invalid: At least one VRP Covers the Route Prefix, but no VRP Matches it."
        supports: "Invalid = covered but not matched"
      - quote: "the attacker need only prepend the \"valid\" source AS to a forged BGP route announcement in order to defeat the protection"
        supports: "origin validation does not stop forged paths with the valid origin"
      - quote: "more as a protection against misconfiguration than as true \"security\" in the strong sense"
        supports: "ROV is protection against misconfiguration more than strong security"
  - id: rfc7454
    title: "RFC 7454: BGP Operations and Security"
    url: https://www.rfc-editor.org/rfc/rfc7454
    org: IETF
    author: J. Durand, I. Pepelnjak, G. Doering
    published: 2015-02
    accessed: 2026-12-02
    section: "6 Filtering; 8 Maximum Prefixes on a Peering"
    kind: spec
    anchors:
      - quote: "IPv4 prefixes longer than /24 and IPv6 prefixes longer than /48 are generally neither announced nor accepted in the Internet"
        supports: "/24 and /48 length limits as common practice, per RIPE, at time of writing"
      - quote: "It is RECOMMENDED to configure a limit on the number of routes to be accepted from a peer."
        supports: "max-prefix limit per peer is recommended"
      - quote: "only customer prefixes SHOULD be accepted, all others SHOULD be discarded"
        supports: "customer inbound filtering: accept only customer prefixes"
      - quote: "In this case, the following prefixes received from a BGP peer will be filtered"
        supports: "inbound filtering with Internet peers (loose option) drops non-globally-routable prefixes"
  - id: rfc7908
    title: "RFC 7908: Problem Definition and Classification of BGP Route Leaks"
    url: https://www.rfc-editor.org/rfc/rfc7908
    org: IETF
    author: K. Sriram, D. Montgomery, D. McPherson, E. Osterweil, B. Dickson
    published: 2016-06
    accessed: 2026-12-02
    section: "2 Working Definition of Route Leaks; 3 Classification of Route Leaks Based on Documented Events"
    kind: spec
    anchors:
      - quote: "A route leak is the propagation of routing announcement(s) beyond their intended scope."
        supports: "definition of route leak"
      - quote: "Route leaks can be accidental or malicious but most often arise from accidental misconfigurations."
        supports: "leaks mostly accidental"
      - quote: "the leaked update is accepted and propagated) because the second ISP prefers customer announcement over peer announcement"
        supports: "customer-learned leaked route often wins"
      - quote: "strips the received AS path and re-originates the prefix"
        supports: "type 5 re-origination"
---

## Core ideas

- BGP exchanges reachability between autonomous systems (ASes) over TCP port 179 [@rfc4271]. It is a policy protocol: what you announce and accept is configuration, not discovery.
- Each route carries an AS_PATH; a speaker prepends its own AS when advertising to an external peer [@rfc4271].
- Nothing in base BGP proves that the origin AS is entitled to a prefix. That is what origin validation adds [@rfc6811].
- Leaks mostly arise from accidental misconfiguration [@rfc7908]. The recommended defence is filtering at customer and peer boundaries [@rfc7454].

## Key mechanisms

- **Route lifecycle.** A route is a prefix plus attributes. It is withdrawn by listing the prefix as withdrawn, by announcing a replacement, or by closing the session, which removes everything learned over it [@rfc4271].
- **Selection.** Highest local preference first; then fewest ASes in AS_PATH, lowest ORIGIN, lowest MED (same neighbouring AS only), external over internal, lowest IGP cost, then router-id and peer-address tie-breaks [@rfc4271].
- **Loops.** Routes whose AS_PATH contains the local AS should be excluded [@rfc4271].
- **Origin validation.** A ROA-derived record gives prefix, max length and origin AS. A route is Valid if matched, Invalid if covered but unmatched, NotFound if not covered [@rfc6811].

## Facts worth remembering

| Fact | Value |
|---|---|
| Transport | TCP 179 [@rfc4271] |
| Hold time | Negotiated minimum of both sides, zero or at least 3 s; a reasonable maximum KEEPALIVE interval is one third of it [@rfc4271] |
| Customary length limits | Not accepting IPv4 longer than /24 or IPv6 longer than /48 is common practice [@rfc7454] |
| Leak types | RFC 7908 lists six (hairpin, lateral ISP, provider to peer, peer to provider, re-origination, internal/more-specific) [@rfc7908] |

## Common misconceptions

- "BGP picks the fastest path." It picks by policy first, then AS-path length [@rfc4271].
- "A ROA stops hijacks." It does not validate the path; prepending the valid origin defeats it, and RFC 6811 calls it protection against misconfiguration more than strong security [@rfc6811].
- "Leaks are attacks." Most arise from accidental misconfiguration [@rfc7908].
- "A session drop is local." The peer's routes are invalidated and withdrawals propagate [@rfc4271].

## Practical implications

- IPv4 prefixes longer than /24 are generally neither announced nor accepted (as of RFC 7454, 2015; may change), so /24 is the practical floor [@rfc7454].
- Limit prefixes per session so a leak from a peer shuts the session down instead of filling your table [@rfc7454].
- Accept only a customer's own prefixes from them; towards customers, filter non-globally-routable prefixes, overly specific routes and (unless they want it) the default route [@rfc7454].
- Publish ROAs matching what you announce, and decide your policy for Invalid routes: RFC 6811 calls it a local policy matter to be applied with care [@rfc6811].

## Terminology

| Term | Meaning |
|---|---|
| AS / ASN | Network under one routing policy, identified by number |
| Transit / peering | Paid reachability to everything / exchange of own and customer routes (conventional usage, not defined in RFC 4271) |
| ROA | Signed statement of which AS may originate a prefix |
| Route leak | Announcement propagated beyond its intended scope [@rfc7908] |
