---
domain: networking
topic: ipv6
type: guide
title: IPv6
updated: 2026-12-02
references:
  - id: rfc4291
    title: "RFC 4291: IP Version 6 Addressing Architecture"
    url: https://www.rfc-editor.org/rfc/rfc4291
    org: IETF
    author: R. Hinden, S. Deering
    published: 2006-02
    accessed: 2026-12-02
    section: "2.2 Text Representation of Addresses; 2.4 Address Type Identification; 2.5.1 Interface Identifiers; 2.5.6 Link-Local IPv6 Unicast Addresses; 2.7.1 Pre-Defined Multicast Addresses"
    kind: spec
  - id: rfc4861
    title: "RFC 4861: Neighbor Discovery for IP version 6 (IPv6)"
    url: https://www.rfc-editor.org/rfc/rfc4861
    org: IETF
    author: T. Narten, E. Nordmark, W. Simpson, H. Soliman
    published: 2007-09
    accessed: 2026-12-02
    section: "4 Message Formats; 4.2 Router Advertisement Message Format; 4.6.2 Prefix Information; 6.1 Message Validation; 7.2 Address Resolution"
    kind: spec
  - id: rfc4862
    title: "RFC 4862: IPv6 Stateless Address Autoconfiguration"
    url: https://www.rfc-editor.org/rfc/rfc4862
    org: IETF
    author: S. Thomson, T. Narten, T. Jinmei
    published: 2007-09
    accessed: 2026-12-02
    section: "5.4 Duplicate Address Detection; 5.5 Creation of Global Addresses"
    kind: spec
  - id: rfc8305
    title: "RFC 8305: Happy Eyeballs Version 2: Better Connectivity Using Concurrency"
    url: https://www.rfc-editor.org/rfc/rfc8305
    org: IETF
    author: D. Schinazi, T. Pauly
    published: 2017-12
    accessed: 2026-12-02
    section: "3 Hostname Resolution; 4 Sorting Addresses; 5 Connection Attempts"
    kind: spec
  - id: rfc4890
    title: "RFC 4890: Recommendations for Filtering ICMPv6 Messages in Firewalls"
    url: https://www.rfc-editor.org/rfc/rfc4890
    org: IETF
    author: E. Davies, J. Mohacsi
    published: 2007-05
    accessed: 2026-12-02
    section: "4.3 Recommendations for ICMPv6 Transit Traffic; 4.4 Recommendations for ICMPv6 Local Configuration Traffic"
    kind: spec
  - id: aws-dhcp-options
    title: "Amazon VPC User Guide: DHCP option sets in Amazon VPC"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/VPC_DHCP_Options.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
  - id: aws-how-it-works
    title: "Amazon VPC User Guide: How Amazon VPC works"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/how-it-works.html
    org: AWS
    accessed: 2026-12-02
    section: "Access the internet"
    kind: official-docs
---

## Why it matters

Most cloud and mobile clients already prefer IPv6 when a AAAA record exists, so an IPv6 path you forgot about (a security group, a missing route, a blocked ICMPv6 type) shows up as slow or failing connections only for some users.

## The 80/20

1. Read an address: eight hex groups, `::` once, link-local `fe80::/10`, multicast `ff00::/8` [@rfc4291]. Nothing else to memorise to start.
2. There is no ARP and no broadcast. Neighbor Discovery runs on ICMPv6 and multicast, so ICMPv6 is part of the link layer in effect [@rfc4861].
3. Hosts configure themselves from Router Advertisements; DHCPv6 is optional and signalled by the M/O flags [@rfc4861] [@rfc4862].
4. Filtering ICMPv6 like ICMPv4 breaks things: Packet Too Big and ND must be allowed [@rfc4890].
5. Dual-stack clients try IPv6 first and fall back fast, so broken IPv6 degrades latency before it causes outages [@rfc8305].
6. On AWS, IPv6 has its own routes and gateway behaviour [@aws-how-it-works].

Defer: transition mechanisms (NAT64, 464XLAT), extension headers, privacy-address algorithms, prefix delegation.

## How it works

### Addressing

```
2001:db8:0:1:0:0:0:5   ->  2001:db8:0:1::5     (:: once, longest zero run)
|---- 64-bit prefix ---||-- 64-bit interface id --|
```

Text rules and the special prefixes are in [@rfc4291]. Most unicast addresses carry a 64-bit interface identifier [@rfc4291]. IPv6 has no broadcast; anycast addresses are drawn from the unicast space [@rfc4291]. Documentation prefix `2001:db8::/32` is used in examples only; I did not open its registry, so it is an example convention here.

### Neighbor Discovery

NS and NA replace ARP request and reply ([Ethernet and ARP](topic:ethernet-arp)). The NS is sent to the solicited-node multicast address built from the target's low 24 bits, so only a few hosts even receive it [@rfc4291] [@rfc4861]. RAs advertise routers, prefixes and the M/O flags [@rfc4861]. Hop Limit 255 means the packet cannot have crossed a router, which is the check against off-link spoofing [@rfc4861]. Reachability states: INCOMPLETE, REACHABLE, STALE, DELAY, PROBE [@rfc4861].

### Address configuration

- **SLAAC.** The host appends an interface identifier to each RA prefix whose A flag is set; prefix plus identifier must be 128 bits [@rfc4862].
- **DAD.** Every unicast address is tested before assignment, whatever its source; an address in use is not assigned. The RFC notes DAD is not fully reliable [@rfc4862].
- **Lifetimes.** Deprecated addresses serve existing connections but not new ones when an alternative exists [@rfc4862].
- **DHCPv6.** Signalled by M (addresses) and O (other info) [@rfc4861]. On AWS a dual-stack instance gets only its address from the IPv6 DHCP server; an IPv6-only subnet also gets DNS names [@aws-dhcp-options].

### Dual stack and Happy Eyeballs

A client sends the AAAA query then the A query without waiting for both. If A returns first it waits up to a 50 ms Resolution Delay for AAAA. Addresses are sorted (RFC 6724, not read here) and interleaved by family; attempts start one at a time, 250 ms apart by default, and the first success cancels the rest [@rfc8305].

## Practical examples

Commands, output not captured:

```
ip -6 addr show dev eth0     # link-local and global addresses, lifetimes
ip -6 route                  # default route learned from an RA
ip -6 neigh show             # ND cache, states as in ARP
curl -6 https://example.com  # force IPv6; curl -4 forces IPv4
```

Derivation (not captured): the solicited-node group for an address ending `...:ab:cdef` is `ff02::1:ffab:cdef`, from the prefix plus low 24 bits [@rfc4291].

AWS: a subnet with an IPv6 CIDR still needs an IPv6 route (to an internet gateway, or an egress-only gateway for outbound-only) [@aws-how-it-works].

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Connections to a dual-stack host hang about a quarter second | IPv6 attempt fails, fallback after Connection Attempt Delay [@rfc8305] | `curl -6` fails, `curl -4` works |
| IPv6 works then stalls on large transfers | Packet Too Big dropped on the path [@rfc4890] | Allow type 2; compare small and large requests |
| Host has link-local only | No RA received or RA filtered | `ip -6 route` has no default; capture ICMPv6 type 134 |
| No neighbours resolve | NS/NA blocked on the firewall | `ip -6 neigh` stuck INCOMPLETE [@rfc4861] |
| No DNS on a dual-stack instance | On dual-stack subnets DHCPv6 gives only the address, not DNS [@aws-dhcp-options]; IPv6-only subnets do get DNS | Check IPv4 option set |

## Trade-offs

- Dual-stack costs two rule sets and two route sets; IPv6-only reduces that but needs everything reachable over IPv6 (transition tech not covered).
- Publishing AAAA moves clients onto the IPv6 path first [@rfc8305]; unready IPv6 turns into user-visible delay.
- Static addresses vs SLAAC: SLAAC avoids a server but gives you less control of what an address is.

## Troubleshooting

1. `ip -6 addr`: is there a global address and is it not deprecated [@rfc4862]?
2. `ip -6 route`: is there a default route?
3. `ip -6 neigh`: is the gateway resolved?
4. Test a small then a large request with `curl -6`; failure only on large means Packet Too Big [@rfc4890].
5. Check firewall and security-group rules for ICMPv6.

## Related topics

- [IP addressing](topic:ip-addressing), [IP routing](topic:ip-routing), [ICMP and MTU](topic:icmp-mtu): prerequisites.
- [NAT](topic:nat): largely absent in IPv6; [DNS](topic:dns): AAAA records; [VPC fundamentals](topic:vpc-fundamentals).

Defer: NAT64/464XLAT and extension headers.
