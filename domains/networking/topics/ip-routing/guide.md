---
domain: networking
topic: ip-routing
type: guide
title: IP routing and forwarding
updated: 2026-12-05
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
        supports: "Longest matching prefix wins"
      - quote: "then the router MUST generate a Destination Unreachable, Code 0 (Network Unreachable) ICMP message"
        supports: "No route at all: router sends ICMP Destination Unreachable"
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
    anchors:
      - quote: "Packets are discarded silently. The local senders get an EINVAL error"
        supports: "blackhole route drops silently"
      - quote: "kernel - the route was installed by the kernel during autoconfiguration."
        supports: "proto kernel marks a route the kernel created itself (e.g. on address assignment)"
      - quote: "this command gets a single route to a destination and prints its contents exactly as the kernel sees it"
        supports: "ip route get asks the kernel for the route a destination would use"
      - quote: "The rest of the values are not reserved and the administrator is free to assign"
        supports: "Protocol labels other than the reserved ones (such as dhcp) are assigned by whoever installs the route"
  - id: kernel-ip-sysctl
    title: "IP Sysctl - The Linux Kernel documentation"
    url: https://docs.kernel.org/networking/ip-sysctl.html
    org: Linux kernel
    accessed: 2026-12-01
    section: "rp_filter; ip_forward"
    kind: official-docs
    anchors:
      - quote: "If using asymmetric routing or other complicated routing, then loose mode is recommended"
        supports: "Kernel docs recommend loose rp_filter for asymmetric routing"
      - quote: "Default value is 0. Note that some distributions enable it in startup scripts"
        supports: "rp_filter kernel default 0, some distributions enable it"
      - quote: "1 - Strict mode as defined in RFC3704 Strict Reverse Path Each incoming packet is tested against the FIB"
        supports: "Strict rp_filter drops packets that arrive on an interface that is not the best reverse path (asymmetric paths break)"
      - quote: "Forward Packets between interfaces."
        supports: "ip_forward enables forwarding between interfaces; default 0 (disabled)"
  - id: traceroute-man
    title: "traceroute(8) (Linux man-pages)"
    url: https://man7.org/linux/man-pages/man8/traceroute.8.html
    org: man7.org
    accessed: 2026-12-01
    section: "DESCRIPTION; LIST OF AVAILABLE METHODS"
    kind: official-docs
    anchors:
      - quote: "port of the first probe is 33434"
        supports: "Default UDP probes start at port 33434"
  - id: aws-route-priority
    title: "Amazon VPC User Guide: How route priority works"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/route-tables-priority.html
    org: AWS
    accessed: 2026-12-01
    section: "Longest prefix match; Route priority for static and dynamically propagated routes"
    kind: official-docs
    anchors:
      - quote: "If the destination of a propagated route is identical to the destination of a static route, the static route takes priority"
        supports: "Static beats propagated for identical destination"
  - id: aws-route-concepts
    title: "Amazon VPC User Guide: Route table concepts"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/RouteTables.html
    org: AWS
    accessed: 2026-12-01
    section: "Route table concepts"
    kind: official-docs
    anchors:
      - quote: "there is a local route for IPv4 and a local route for IPv6"
        supports: "One local route per IP family"
      - quote: "A route table that you create for your VPC"
        supports: "In AWS you create custom route tables"
      - quote: "The range of IP addresses where you want traffic to go (destination CIDR)"
        supports: "Each route has a destination CIDR"
      - quote: "The gateway, network interface, or connection through which to send the destination traffic"
        supports: "Each route has a target"
  - id: aws-route-options
    title: "Amazon VPC User Guide: Example routing options"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/route-table-options.html
    org: AWS
    accessed: 2026-12-01
    section: "Routing for a middlebox appliance; Routing to a NAT device"
    kind: official-docs
    anchors:
      - quote: "You must disable source/destination checking on the appliance"
        supports: "Middlebox appliance needs source/destination check disabled"
      - quote: "The appliance must be configured in a separate subnet to the source or destination traffic"
        supports: "Appliance cannot share a subnet with inspected traffic"
      - quote: "We prioritize the most specific route"
        supports: "The more specific routes beat the default"
  - id: aws-tgw
    title: "Amazon VPC Transit Gateways: How AWS Transit Gateway works"
    url: https://docs.aws.amazon.com/vpc/latest/tgw/how-transit-gateways-work.html
    org: AWS
    accessed: 2026-12-01
    section: "Stateful appliances and appliance mode"
    kind: official-docs
    anchors:
      - quote: "uses the same Availability Zone for that VPC attachment for the lifetime of a flow of traffic"
        supports: "Appliance mode pins a flow to one AZ"
      - quote: "This ensures that the transit gateway uses the same Availability Zone for that VPC attachment for the lifetime of a flow of traffic between source and destination."
        supports: "Without appliance mode a transit gateway can send the response to an appliance that never saw the request; appliance mode pins the flow to one AZ"
---

## Why it matters

Every "connection timed out" that is not a DNS or TLS problem ends in one question: does each device on the path have a route to the destination, and one back? Hosts, containers, VPC subnets and physical routers all answer it the same way: a table lookup, longest prefix wins [@rfc1812]. Learning to read that table explains public versus private subnets, why a peering connection "doesn't work", and why a stateful firewall sees half a flow.

## The 80/20

- The route table lookup decides everything: every route whose prefix contains the destination is a candidate, and the longest prefix wins [@rfc1812]. The default route `0.0.0.0/0` is just the shortest possible prefix.
- Timeouts need a route both ways: nothing ties the return path to the forward path, so check the return table too (derivation).
- With no matching route, a router replies ICMP Destination Unreachable [@rfc1812]; a Linux `blackhole` route drops silently instead [@iproute2-route].
- TTL is decreased by every processing module, which bounds hops and is what traceroute exploits [@rfc791] [@traceroute-man].
- Asymmetric paths break stateful devices: strict `rp_filter` drops packets, and without appliance mode a transit gateway can send the response to an appliance that never saw the request [@kernel-ip-sysctl] [@aws-tgw].

Defer: interior protocols (OSPF, IS-IS) and policy routing / multiple tables.

## How it works

### Forwarding versus routing

Forwarding is the data plane: for each packet, validate the header, decide whether it is for this node, find the next hop, send [@rfc1812]. Routing is the control plane: whatever fills the table. Sources are connected prefixes (created when an interface gets an address), static routes, DHCP (the default gateway), and protocols such as [BGP](topic:bgp). In AWS, you create route tables and associate them with subnets; each route is a destination CIDR plus a target [@aws-route-concepts]. That the provider's network does the lookup is an inference.

### Longest-prefix match

Take every route whose prefix contains the destination; the longest wins [@rfc1812]. The default route `0.0.0.0/0` is just the shortest possible prefix. This is the same aligned-block arithmetic as in [IP addressing](topic:ip-addressing). The AWS rule has the same shape, with extra tie-breaks for equal prefixes: static before propagated, and among propagated routes Direct Connect BGP before VPN static before VPN BGP [@aws-route-priority].

```
10.0.0.0/16   local          VPC itself
172.31.0.0/16 pcx-123        peering
0.0.0.0/0     igw-456        everything else
dst 172.31.4.4 -> pcx;  dst 10.0.9.9 -> local;  dst 8.8.8.8 -> igw
```
(Table shape taken from the AWS example [@aws-route-priority].)

### Next hop and delivery

A winning route says either "on this interface, deliver directly" or "via this gateway". For a gateway route the router makes the same decision again for the gateway address, then resolves it to a link-layer address ([Ethernet and ARP](topic:ethernet-arp)). The IP destination never changes in transit; only the link-layer addressing does (NAT is the exception, see [NAT](topic:nat)).

### TTL and ICMP

TTL is a hop-bounding counter: every processing module decreases it by at least one, and a datagram at zero is destroyed [@rfc791]. The discarding router returns ICMP time-exceeded; traceroute exploits that by sending probes with TTL 1, 2, 3 and reading who answers [@traceroute-man]. With no matching route, a router replies ICMP Destination Unreachable [@rfc1812]. In Linux, route type chooses the behaviour: `unreachable` (ICMP host-unreachable), `blackhole` (silent drop), `prohibit` (administratively prohibited) [@iproute2-route].

### Asymmetric routing

Nothing ties the return path to the forward path. Multi-homed hosts, ECMP, and cloud gateways make asymmetry common. It is harmless to routers and harmful to anything keeping state in the path:

- **Linux rp_filter.** Strict mode (1) drops a packet when the interface it arrived on is not the best reverse path to its source. Loose mode (2) requires only that the source be reachable via some interface. The kernel documentation recommends loose mode for asymmetric routing [@kernel-ip-sysctl].
- **Stateful appliances.** Without appliance mode, a transit gateway keeps a flow in its originating Availability Zone, so the response can reach a different appliance that never saw the request and drops it. Appliance mode pins both directions to one zone for the flow's lifetime [@aws-tgw].

## Practical examples

Captured on a Linux host (private addresses, Azure-style cloud VM):

```
$ ip route
default via 10.1.0.1 dev eth0 proto dhcp src 10.1.1.92 metric 100
10.1.0.0/20 dev eth0 proto kernel scope link src 10.1.1.92 metric 100
172.17.0.0/16 dev docker0 proto kernel scope link src 172.17.0.1 linkdown
$ ip route get 10.1.3.4          # inside 10.1.0.0/20
10.1.3.4 dev eth0 src 10.1.1.92
$ ip route get 1.1.1.1           # falls to default
1.1.1.1 via 10.1.0.1 dev eth0 src 10.1.1.92
$ ip route get 127.0.0.1
local 127.0.0.1 dev lo src 127.0.0.1
```

(Some routes and a `cache` line omitted.) `proto dhcp` is a label the DHCP client puts on the route it installs (the man page leaves unreserved protocol values to whoever adds the route); `proto kernel scope link` marks a prefix the kernel created when the address was assigned. `ip route get` queries the kernel as if sending, without sending a packet [@iproute2-route]. The `via` form means hand to a gateway; its absence means on-link.

A cloud example, a private subnet that reaches S3 through an endpoint, a peer VPC through peering, and everything else through NAT. The more specific routes beat the default [@aws-route-options]:

```
0.0.0.0/0       nat-gateway
pl-xxxxxxxx     vpce       (S3 prefix list)
10.25.0.0/16    pcx        (peer VPC)
```

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Timeout to one network only | Missing or wrong route on one side; return route missing | `ip route get <dst>`; read both route tables |
| Immediate "No route to host" | Kernel has no route, or an `unreachable` route [@iproute2-route] | `ip route get`; `ip route` (look for an unreachable route) |
| Silent drop, no ICMP | `blackhole` route, or a filter | `ip route` (look for a blackhole route); capture |
| Traffic takes an unexpected path | A more specific route exists (peering, endpoint, propagated VPN) [@aws-route-priority] | List every route containing the destination |
| Works from one host, not another | Different subnet route table association | Which table is the subnet associated with |
| Only some flows via a firewall fail | Asymmetric path; stateful device sees one direction [@aws-tgw] | Compare forward and return hops; check appliance mode |
| Packets arrive and vanish on a multi-homed host | Strict `rp_filter` [@kernel-ip-sysctl] | `sysctl net.ipv4.conf.all.rp_filter`; capture shows request, no reply |
| Linux router does not forward | `ip_forward` is 0 by default [@kernel-ip-sysctl] | `sysctl net.ipv4.ip_forward` |
| Loop, `Time exceeded` repeating hops | Routes pointing at each other | traceroute shows alternating addresses until max hops |

## Trade-offs

- **Specific routes versus a summary.** Specific routes let you steer one subnet (to an appliance, an endpoint) at the cost of table entries to maintain; AWS lets a route be more specific than `local` to redirect in-VPC traffic [@aws-route-options]. Summaries are simpler but cannot be partially overridden.
- **Static versus dynamic.** Static routes are predictable and win ties over propagated ones in AWS [@aws-route-priority]; dynamic routes adapt to failure but can introduce unexpected paths.
- **Strict versus loose rp_filter.** Strict limits source spoofing; loose tolerates asymmetric routing [@kernel-ip-sysctl].
- **Central inspection.** Routing all traffic through an appliance gives one control point, but requires symmetry, so appliance mode or per-zone routing [@aws-tgw]; the appliance also needs source/destination checking disabled and cannot be in the same subnet as the traffic it inspects [@aws-route-options].

## Troubleshooting

1. On the source: `ip route get <dst>`. Which interface, which gateway, which source address? If it says unreachable, stop; the problem is local.
2. Read the next hop's route table (cloud: the table associated with the subnet, not just the main one). List all routes containing the destination and pick the longest.
3. Check the return path the same way, from the destination back to the source address. Remember NAT changes which source address the destination sees.
4. `traceroute <dst>` (or `tracepath`). The last responding hop is where to look; `*` means only silence for that probe, and `!H`, `!N`, `!X` hint at unreachable or prohibited [@traceroute-man]. Probes use UDP by default, so filters may differ from your real protocol.
5. If forward and return both look right, suspect state: `rp_filter`, a firewall, or an asymmetric path through a stateful device.

## Related topics

- [IP addressing](topic:ip-addressing): the prefix arithmetic this builds on.
- [Ethernet and ARP](topic:ethernet-arp): how a next hop becomes a frame.
- [NAT](topic:nat): rewrites addresses at a routing boundary.
- [VPC fundamentals](topic:vpc-fundamentals): cloud route tables, gateways and endpoints.
- [BGP](topic:bgp): how routes are exchanged between networks.

Defer: interior protocols (OSPF, IS-IS) unless you operate physical networks, and policy routing / multiple tables beyond what the examples show.
