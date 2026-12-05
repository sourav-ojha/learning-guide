---
domain: networking
topic: bgp
type: guide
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
      - quote: "It is RECOMMENDED to configure a limit on the number of routes to be accepted from a peer."
        supports: "max-prefix limit per peer is recommended"
      - quote: "only customer prefixes SHOULD be accepted, all others SHOULD be discarded"
        supports: "customer inbound filtering: accept only customer prefixes"
      - quote: "general filtering outside of these is RECOMMENDED"
        supports: "default route not normally accepted or advertised"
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

## Why it matters

BGP stitches the internet's networks together, and also connects your cloud VPN or Direct Connect link to your data centre. When it goes wrong, whole services disappear or traffic detours through the wrong network, regardless of how well your application is built.

## The 80/20

- An AS announces prefixes to neighbours; neighbours choose among candidates and re-announce, prepending their AS [@rfc4271].
- Selection is policy first (local preference), then shortest AS_PATH, then tie-breaks [@rfc4271].
- The most specific prefix wins at forwarding time ([longest-prefix match](glossary:longest-prefix-match)), regardless of which route BGP preferred for the covering prefix. This is why hijacks use more-specifics (derived from forwarding rules).
- Hijacks and leaks are accepted because neighbours do not filter. Prefix filters, max-prefix limits and origin validation are the defences [@rfc7454] [@rfc6811].
- Withdrawing your prefixes (or losing sessions) makes you unreachable globally within the time updates propagate [@rfc4271].

Defer: iBGP design, route reflectors, communities, MED tuning, confederations, BGPsec.

## How it works

### Sessions and routes

Two routers open a TCP connection to port 179 and exchange UPDATE messages carrying prefixes and attributes [@rfc4271]. A reasonable maximum interval between KEEPALIVEs is one third of the negotiated hold time; if nothing arrives in the hold time the session is torn down with a notification, and every route learned over it is invalid [@rfc4271]. A route stops being usable when it is explicitly withdrawn, replaced, or its session closes [@rfc4271]. In cloud, the same machinery appears at small scale: Direct Connect requires your device to speak BGP [see [cloud connectivity](topic:cloud-connectivity)].

### Selection

For each prefix, the local AS ranks candidates: highest local preference, then fewest ASes in the path, lowest ORIGIN, lowest MED among routes from the same neighbouring AS, eBGP over iBGP, lowest interior cost to the next hop, then lowest BGP identifier and peer address [@rfc4271]. Operators set local preference by relationship (customers over peers over transit is a common convention, not in RFC 4271), which is why a customer-learned leaked route often wins [@rfc7908].

### Peering and transit

A network buys transit from larger ones, and peers with others to exchange traffic for their own and customers' routes. Announcing a route learned from one provider or peer to another violates that business logic, and this is a route leak [@rfc7908].

### Failure classes

- **Route leak:** propagation beyond intended scope, usually accidental [@rfc7908]. RFC 7908 types include a multihomed customer passing one upstream's routes to another, and a peer re-announcing to other peers [@rfc7908].
- **Hijack / mis-origination:** an AS announces a prefix it does not hold. RFC 7908 type 5, re-origination, strips the path and originates as own [@rfc7908].
- **Withdrawal / session loss:** the prefix or the whole AS disappears from the table [@rfc4271].

### Defences

- Filter customers to their own prefixes and ASNs; peers by IRR or loose rules; drop bogons and too-specific prefixes, and do not send the default route unless wanted [@rfc7454].
- Max-prefix per session [@rfc7454].
- Route origin validation: Valid, Invalid, NotFound by comparing prefix, length and origin AS with validated ROA records [@rfc6811]. Limits: no path validation, and the checker is only as trustworthy as its data [@rfc6811].

## Practical examples

Illustrative ROA decision (derived from RFC 6811 rules, example prefix from the documentation block):

```
ROA:    192.0.2.0/24  maxLength 24  AS64500
route   192.0.2.0/24  origin AS64500  -> Valid
route   192.0.2.0/24  origin AS64501  -> Invalid (covered, wrong AS)
route   192.0.2.128/25 origin AS64500 -> Invalid (longer than maxLength)
route   198.51.100.0/24 any origin    -> NotFound
```

Inspect public routing data (shape only, commands vary by tool): query a looking glass or a route collector for your prefix and read the AS_PATH.

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Service unreachable from many networks at once | Prefixes withdrawn or session lost | Public looking glass shows prefix missing |
| Traffic routed via unexpected AS | Leak or hijack | Observed AS_PATH differs from expected [@rfc7908] |
| Cloud/VPN route not learned | BGP session down or filtered | Session state, received vs advertised prefixes |
| Session flapping after a peer leak | Max-prefix tripped | Router logs [@rfc7454] |
| Valid ROA but prefix dropped | Longer than maxLength | Compare announcement with ROA [@rfc6811] |

## Trade-offs

- Strict filters block mistakes but need upkeep (IRR data, customer updates) [@rfc7454].
- Rejecting RPKI-Invalid protects against misorigination but depends on ROA accuracy; wrong ROAs cause self-inflicted outages [@rfc6811].
- Announcing more-specifics gives traffic control but adds table size and hijack-like behaviour.

## Troubleshooting

1. Is the session Established? If not, check TCP 179 reachability and ASNs.
2. Are prefixes received? Are they accepted by filters?
3. Is the route best? Compare local preference, then AS_PATH length.
4. Is the forwarding route different from the BGP route (a more specific one)?
5. From outside: what do public collectors show for the prefix and path?

## Related topics

- [IP routing](topic:ip-routing): forwarding and longest match, which BGP feeds.
- [Connecting cloud networks](topic:cloud-connectivity): BGP over VPN and Direct Connect.
- [Anycast](topic:anycast-global-traffic): many origins for one prefix by design.
- [Network attacks](topic:network-attacks): hijacking as an attack.
- Defer: router configuration and attribute tuning.
