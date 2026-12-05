---
domain: networking
topic: ip-routing
type: notes
title: IP routing and forwarding
updated: 2026-12-01
word_budget: 800
references:
  - id: rfc1812
    title: "RFC 1812: Requirements for IP Version 4 Routers"
    url: https://www.rfc-editor.org/rfc/rfc1812
    org: IETF
    author: F. Baker (Ed.)
    published: 1995-06
    accessed: 2026-12-01
    section: "2.2.5.2 Routing; 5.2.1 Forwarding Algorithm; 5.2.2 IP Header Validation; 5.2.4 Determining the Next Hop Address; 5.2.7.1 Destination Unreachable"
    kind: spec
    anchors:
      - quote: "Routers must use the most specific matching route (the longest matching network prefix) when forwarding traffic"
        supports: "longest-prefix match"
      - quote: "then the router MUST generate a Destination Unreachable, Code 0 (Network Unreachable) ICMP message"
        supports: "no route at all (including default) means ICMP Destination Unreachable"
  - id: rfc791
    title: "RFC 791: Internet Protocol"
    url: https://www.rfc-editor.org/rfc/rfc791
    org: IETF
    author: J. Postel
    published: 1981-09
    accessed: 2026-12-01
    section: "3.1 Internet Header Format (Time to Live)"
    kind: spec
    anchors:
      - quote: "must decrease the TTL by at least one even if it process the datagram in less than a second"
        supports: "Every module decreases TTL by at least one"
  - id: iproute2-route
    title: "ip-route(8) - Linux manual page"
    url: https://man7.org/linux/man-pages/man8/ip-route.8.html
    org: man7.org
    accessed: 2026-12-01
    section: "Route types; ip route get"
    kind: official-docs
  - id: kernel-ip-sysctl
    title: "IP Sysctl - The Linux Kernel documentation"
    url: https://docs.kernel.org/networking/ip-sysctl.html
    org: Linux kernel
    accessed: 2026-12-01
    section: "rp_filter; ip_forward"
    kind: official-docs
    anchors:
      - quote: "Forward Packets between interfaces."
        supports: "ip_forward controls forwarding between interfaces"
      - quote: "Possible values: 0 (disabled) 1 (enabled) Default: 0 (disabled)"
        supports: "ip_forward default is 0"
      - quote: "1 - Strict mode as defined in RFC3704 Strict Reverse Path"
        supports: "rp_filter 1 is strict mode"
      - quote: "If using asymmetric routing or other complicated routing, then loose mode is recommended"
        supports: "kernel docs recommend loose mode for asymmetric routing"
      - quote: "Default value is 0. Note that some distributions enable it in startup scripts."
        supports: "rp_filter kernel default 0, some distributions enable it"
  - id: traceroute-man
    title: "traceroute(8) (Linux man-pages)"
    url: https://man7.org/linux/man-pages/man8/traceroute.8.html
    org: man7.org
    accessed: 2026-12-01
    section: "DESCRIPTION; LIST OF AVAILABLE METHODS"
    kind: official-docs
    anchors:
      - quote: "traceroute will probe. The default is 30"
        supports: "traceroute max hops default 30"
      - quote: "Sets the number of probe packets per hop. The default is 3"
        supports: "traceroute 3 probes per hop default"
  - id: aws-route-priority
    title: "Amazon VPC User Guide: How route priority works"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/route-tables-priority.html
    org: AWS
    accessed: 2026-12-01
    section: "Longest prefix match; Route priority for static and dynamically propagated routes"
    kind: official-docs
    anchors:
      - quote: "we randomly choose which route takes priority"
        supports: "Overlapping prefix lists to different targets: random choice of which route takes priority"
      - quote: "Thereafter, the same route always takes priority."
        supports: "The randomly chosen prefix-list route then stays fixed"
      - quote: "Static routes (like VPC peering and internet gateway connections) Prefix list routes Propagated routes Direct Connect BGP routes (dynamic routes) VPN static routes VPN BGP routes (dynamic routes)"
        supports: "AWS priority order after longest prefix: static, prefix list, propagated (Direct Connect BGP, VPN static, VPN BGP)"
  - id: aws-route-concepts
    title: "Amazon VPC User Guide: Route table concepts"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/RouteTables.html
    org: AWS
    accessed: 2026-12-01
    section: "Route table concepts"
    kind: official-docs
  - id: aws-route-options
    title: "Amazon VPC User Guide: Example routing options"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/route-table-options.html
    org: AWS
    accessed: 2026-12-01
    section: "Routing for a middlebox appliance; Routing to a NAT device"
    kind: official-docs
  - id: aws-tgw
    title: "Amazon VPC Transit Gateways: How AWS Transit Gateway works"
    url: https://docs.aws.amazon.com/vpc/latest/tgw/how-transit-gateways-work.html
    org: AWS
    accessed: 2026-12-01
    section: "Stateful appliances and appliance mode"
    kind: official-docs
---

## Core ideas

- Forwarding is a per-packet lookup of the destination address in a table; the most specific (longest) matching prefix wins [@rfc1812].
- Every IP-speaking node has a route table, hosts included. A host's table is usually one connected prefix plus a default route.
- Routing (how the table gets filled: static, DHCP, BGP, OSPF) is the control plane. Forwarding (the lookup per packet) is the data plane. A packet is never routed by a protocol, only by the table.
- Routers are stateless about flows. Each packet is decided alone, and the return path is a separate decision, so asymmetric routing is normal.
- Each hop decrements TTL; at zero the packet is discarded [@rfc791]. That bounds loops and powers traceroute [@traceroute-man].

## Key mechanisms

- **Lookup.** Candidates are all routes whose prefix contains the destination; take the longest prefix [@rfc1812]. `0.0.0.0/0` matches everything and is the default route. Ties between equal prefixes are broken by implementation-specific preference or metric, not by the protocol.
- **Next hop.** A route yields either "deliver directly on this interface" or "send to this gateway address".
- **No route.** The router drops the packet; RFC 1812 says it MUST generate ICMP Destination Unreachable when it has no route at all, default included [@rfc1812]. Linux route types differ: `unreachable` answers with ICMP host-unreachable, `blackhole` drops silently, `prohibit` sends administratively-prohibited [@iproute2-route].
- **TTL.** Every module that processes a datagram decreases TTL by at least one [@rfc791]. The router that reaches zero returns ICMP time-exceeded, revealing its address [@traceroute-man].
- **Linux as a router.** Forwarding between interfaces is off by default (`net.ipv4.ip_forward=0`) [@kernel-ip-sysctl].
- **Reverse-path filter.** `rp_filter` strict mode drops a packet if its source is not best reachable via the arrival interface; loose mode only requires that the source be reachable at all [@kernel-ip-sysctl].

```
dst 10.0.5.9   routes: 10.0.0.0/16 -> pcx      <- /16 matches
                       10.0.5.0/24 -> nat      <- /24 matches, longer: wins
                       0.0.0.0/0   -> igw      <- /0 matches, shortest
```

## Facts worth remembering

| Fact | Value |
|---|---|
| Lookup rule | Longest matching prefix [@rfc1812] |
| Linux `ip_forward` default | 0 (off) [@kernel-ip-sysctl] |
| Linux `rp_filter` values | 0 off, 1 strict, 2 loose; kernel default 0, some distributions enable it at startup [@kernel-ip-sysctl] |
| traceroute defaults | UDP probes from port 33434, 30 hops maximum, 3 probes per hop [@traceroute-man] |
| traceroute annotations | `*` no reply; `!H` host, `!N` network unreachable; `!X` administratively prohibited [@traceroute-man] |
| AWS priority order | Longest prefix, then static, then prefix list, then propagated (Direct Connect BGP, VPN static, VPN BGP) [@aws-route-priority] |
| AWS local route | Default route for in-VPC traffic, one per IP family [@aws-route-concepts] |
| AWS prefix lists | Overlapping prefix lists to different targets: one is chosen at random, then stays fixed [@aws-route-priority] |

## Common misconceptions

- **"Routers remember connections."** Forwarding keeps no per-flow state; each packet is looked up on its own. Firewalls, NAT and load balancers are what hold flow state.
- **"A security group blocked it."** With no route, the packet never reaches the target. Check the route first.
- **"A static route always beats a propagated one."** Only when the destinations are identical; a more specific propagated route wins [@aws-route-priority].
- **"traceroute shows the path the traffic takes."** It shows the forward path of probes. The return path is separate and may differ [@traceroute-man].
- **"Silent hops are broken hops."** `*` means only that no reply arrived for that probe [@traceroute-man].

## Practical implications

- To predict behaviour, list all routes containing the destination and pick the longest. A /32 or a more specific route is the way to steer one host.
- `ip route get <dst>` asks the kernel what it would do without sending a packet [@iproute2-route]. Use it before capturing.
- Asymmetric paths break anything stateful in the middle. In AWS, a transit gateway keeps traffic in the originating Availability Zone, so a stateful appliance in another zone can see only half of a flow; appliance mode pins the flow [@aws-tgw].
- Strict `rp_filter` drops legitimate asymmetric traffic on multi-homed Linux hosts; the kernel documentation recommends loose mode there [@kernel-ip-sysctl].
- In cloud route tables, a route to a middlebox appliance needs source/destination checking disabled on it [@aws-route-options].

## Terminology

| Term | Meaning |
|---|---|
| FIB | Forwarding information base: the table the data plane consults per packet |
| Default route | `0.0.0.0/0`; matches when nothing longer does |
| [Next hop](glossary:next-hop) | The address the packet is handed to next |
| [On-link](glossary:on-link) | Destination inside a directly connected prefix |
| [TTL (IP)](glossary:ttl-ip) | Per-hop counter; discard at zero |
| [Longest-prefix match](glossary:longest-prefix-match) | Rule that picks the most specific matching route |
| [Asymmetric routing](glossary:asymmetric-routing) | Forward and return paths differ |
| [Reverse-path filtering](glossary:reverse-path-filtering) | Dropping packets whose source is not reachable via the arrival interface |
