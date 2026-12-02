---
domain: networking
topic: ip-addressing
type: guide
title: IP addressing and subnetting
updated: 2026-12-02
references:
  - id: rfc791
    title: "RFC 791: Internet Protocol"
    url: https://www.rfc-editor.org/rfc/rfc791
    org: IETF
    author: J. Postel
    published: 1981-09
    accessed: 2026-11-30
    section: "2.3 Function Description (Addressing); 3.1 Internet Header Format"
    kind: spec
  - id: rfc4632
    title: "RFC 4632: Classless Inter-domain Routing (CIDR): The Internet Address Assignment and Aggregation Plan"
    url: https://www.rfc-editor.org/rfc/rfc4632
    org: IETF
    author: V. Fuller, T. Li
    published: 2006-08
    accessed: 2026-11-30
    section: "3.1 Basic Concept and Prefix Notation; 5.1 Rules for Route Advertisement"
    kind: spec
  - id: rfc1122
    title: "RFC 1122: Requirements for Internet Hosts -- Communication Layers"
    url: https://www.rfc-editor.org/rfc/rfc1122
    org: IETF
    author: R. Braden (Ed.)
    published: 1989-10
    accessed: 2026-11-30
    section: "3.2.1.3 Addressing; 3.3.1 Routing Outbound Datagrams"
    kind: spec
  - id: rfc1918
    title: "RFC 1918: Address Allocation for Private Internets"
    url: https://www.rfc-editor.org/rfc/rfc1918
    org: IETF
    author: Y. Rekhter, B. Moskowitz, D. Karrenberg, G. J. de Groot, E. Lear
    published: 1996-02
    accessed: 2026-11-30
    section: "3 Private Address Space; 4 Advantages and Disadvantages; 5 Operational Considerations"
    kind: spec
  - id: rfc3021
    title: "RFC 3021: Using 31-Bit Prefixes on IPv4 Point-to-Point Links"
    url: https://www.rfc-editor.org/rfc/rfc3021
    org: IETF
    author: A. Retana, R. White, V. Fuller, D. McPherson
    published: 2000-12
    accessed: 2026-11-30
    section: "1 Introduction and Motivation; 2.1 Addressing"
    kind: spec
  - id: rfc6598
    title: "RFC 6598: IANA-Reserved IPv4 Prefix for Shared Address Space"
    url: https://www.rfc-editor.org/rfc/rfc6598
    org: IETF
    author: J. Weil, V. Kuarsingh, C. Donley, C. Liljenstolpe, M. Azinger
    published: 2012-04
    accessed: 2026-11-30
    section: "4 Use of Shared CGN Space; 7 IANA Considerations"
    kind: spec
  - id: rfc3927
    title: "RFC 3927: Dynamic Configuration of IPv4 Link-Local Addresses"
    url: https://www.rfc-editor.org/rfc/rfc3927
    org: IETF
    author: S. Cheshire, B. Aboba, E. Guttman
    published: 2005-05
    accessed: 2026-11-30
    section: "2.1 Link-Local Address Selection; 2.7 Link-Local Packets Are Not Forwarded"
    kind: spec
  - id: rfc6890
    title: "RFC 6890: Special-Purpose IP Address Registries"
    url: https://www.rfc-editor.org/rfc/rfc6890
    org: IETF
    author: M. Cotton, L. Vegoda, R. Bonica (Ed.), B. Haberman
    published: 2013-04
    accessed: 2026-11-30
    section: "2.2.1 Information Requirements"
    kind: spec
  - id: iana-ipv4-special
    title: "IANA IPv4 Special-Purpose Address Registry"
    url: https://www.iana.org/assignments/iana-ipv4-special-registry/iana-ipv4-special-registry.xhtml
    org: IANA
    accessed: 2026-11-30
    kind: spec
  - id: rfc5771
    title: "RFC 5771: IANA Guidelines for IPv4 Multicast Address Assignments"
    url: https://www.rfc-editor.org/rfc/rfc5771
    org: IETF
    author: M. Cotton, L. Vegoda, D. Meyer
    published: 2010-03
    accessed: 2026-11-30
    section: "3 Definition of Current Assignment Practice; 4 Local Network Control Block"
    kind: spec
  - id: aws-subnet-sizing
    title: "Amazon VPC User Guide: Subnet CIDR blocks"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html
    org: AWS
    accessed: 2026-11-30
    section: "Subnet sizing for IPv4"
    kind: official-docs
  - id: aws-vpc-cidr
    title: "Amazon VPC User Guide: VPC CIDR blocks"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/vpc-cidr-blocks.html
    org: AWS
    accessed: 2026-11-30
    section: "IPv4 VPC CIDR blocks; Manage IPv4 CIDR blocks for a VPC; IPv4 CIDR block association restrictions"
    kind: official-docs
  - id: aws-peering-basics
    title: "Amazon VPC Peering Guide: How VPC peering connections work"
    url: https://docs.aws.amazon.com/vpc/latest/peering/vpc-peering-basics.html
    org: AWS
    accessed: 2026-11-30
    section: "VPC peering limitations"
    kind: official-docs
  - id: aws-ec2-addressing
    title: "Amazon EC2 User Guide: Amazon EC2 instance IP addressing"
    url: https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/using-instance-addressing.html
    org: AWS
    accessed: 2026-11-30
    section: "Link-local addresses"
    kind: official-docs
  - id: docker-networking
    title: "Docker Engine documentation: Networking overview"
    url: https://docs.docker.com/engine/network/
    org: Docker
    accessed: 2026-11-30
    section: "Subnet allocation"
    kind: official-docs
  - id: man-ip-route
    title: "ip-route(8) - Linux manual page"
    url: https://man7.org/linux/man-pages/man8/ip-route.8.html
    org: man7.org
    accessed: 2026-11-30
    section: "ip route get"
    kind: official-docs
---

## Why it matters

An address plus a prefix length answers the question every host asks about every packet: is the destination my neighbour, and if not, who gets it. Many tickets come down to that arithmetic:

- A security group rule for `10.0.0.0/8` meant to cover one VPC.
- Peering rejected, or a VPN black-holing traffic, from overlapping ranges.
- A /27 subnet exhausted during scale-out, with five addresses kept by the platform.
- A Docker host that cannot reach an internal service because a bridge claimed its range.

## The 80/20

- A prefix `/N` makes the first N bits the network and the rest hosts; it holds 2^(32−N) addresses, and prefixes are aligned blocks that are either disjoint or nested [@rfc4632].
- A host compares a destination against its own prefix only: inside means deliver directly, outside means send to the gateway [@rfc1122]. A wrong mask therefore fails only for some destinations.
- Private (RFC 1918) ranges are free to use and so not unique; overlap is harmless until two networks are joined [@rfc1918].
- On AWS every subnet loses five addresses, and a VPC block cannot be resized [@aws-subnet-sizing] [@aws-vpc-cidr].
- Debug with `ip -br addr` and `ip route get <dst>` [@man-ip-route].

Defer: classful addressing, drills.

## How it works

### An address is 32 bits, written as four octets

IPv4 source and destination addresses are fixed 32-bit header fields [@rfc791]. Dotted-decimal notation writes each of the four bytes in decimal, so every octet is 0 to 255 and `10.20.37.200` is just one 32-bit number. RFC 791 separates names (what), addresses (where) and routes (how to get there) [@rfc791]; DNS owns the first and [IP routing](topic:ip-routing) the last.

### A prefix splits the address into network and host bits

CIDR notation appends `/N`, 0 to 32, meaning the first N bits are the network part and the remaining 32 − N bits identify hosts inside it [@rfc4632]. CIDR replaced the fixed class A/B/C boundaries, so the split can fall on any bit [@rfc4632]. The same information written as a netmask has N one-bits followed by zeros: /16 is `255.255.0.0`, /13 is `255.248.0.0` [@rfc4632].

A prefix of length N contains 2^(32−N) addresses [@rfc4632]:

| Prefix | Addresses | Mask | Where you see it |
|---|---|---|---|
| /32 | 1 | 255.255.255.255 | A single host |
| /28 | 16 | 255.255.255.240 | Smallest AWS VPC or subnet |
| /24 | 256 | 255.255.255.0 | Typical small subnet |
| /20 | 4,096 | 255.255.240.0 | Typical workload subnet |
| /16 | 65,536 | 255.255.0.0 | Largest AWS VPC block |
| /0 | 4,294,967,296 | 0.0.0.0 | Everything; the default route |

Two addresses per conventional subnet are not hosts: host bits all zero name the network, all one are the directed broadcast [@rfc1122] [@rfc3021]. Usable hosts are therefore 2^(32−N) − 2. The exception is /31: on a point-to-point link both addresses are treated as hosts[@rfc3021].

A prefix is canonical only when its host bits are zero: `10.20.37.200/20` is a host in the network `10.20.32.0/20`. The AWS API silently rewrites non-canonical input [@aws-vpc-cidr].

### Subnet arithmetic without a calculator

Only one octet is ever interesting: the one the prefix boundary falls inside. Octets before it are fully network, octets after it are fully host.

1. The interesting octet is the one the prefix ends in: /1–/8 first, /9–/16 second, /17–/24 third, /25–/32 fourth.
2. Block size there is 2^(8 − bits used in that octet), or 256 minus the mask octet.
3. Round the address's octet down to a multiple of the block size: that is the network, later octets 0.
4. Add block size − 1 and set later octets to 255: that is the broadcast address. Hosts lie between.

| Bits used in the octet | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Prefix (4th / 3rd / 2nd octet) | /25 /17 /9 | /26 /18 /10 | /27 /19 /11 | /28 /20 /12 | /29 /21 /13 | /30 /22 /14 | /31 /23 /15 | /32 /24 /16 |
| Block size | 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 |
| Mask octet | 128 | 192 | 224 | 240 | 248 | 252 | 254 | 255 |

Subnets can only start on multiples of their block size, so `10.0.10.0/20` is not a valid network. A /16 is two /17s, sixteen /20s, 256 /24s.

### Containment and overlap

Prefixes are aligned blocks, so two are either disjoint or nested. To test, round both addresses down at the shorter prefix length: `172.17.0.0/16` sits inside `172.16.0.0/12` because at /12 (block size 16) 17 rounds to 16.

When several prefixes contain a destination, forwarding uses the longest [@rfc4632]; that is why `0.0.0.0/0` works as a default. A more specific prefix inside a range you thought was yours quietly takes that slice of traffic. Mechanics: [IP routing](topic:ip-routing).

### On-link or via the gateway

A host applies its own mask to both its own address and the destination. If the network bits match, the destination is on the connected network and is delivered directly; otherwise the host sends the packet to its default gateway [@rfc1122].

```
host 10.10.3.7/24, default gateway 10.10.3.1

dst 10.10.3.200 -> 10.10.3.0/24 == mine    -> deliver on-link
dst 10.10.7.20  -> 10.10.7.0/24 != mine    -> send to 10.10.3.1
dst 8.8.8.8     -> no match                -> send to 10.10.3.1
```

On Linux these are two routes: a connected route for the interface's prefix (link scope, no gateway) and a default route with one [@man-ip-route]. On-link delivery resolves the destination's own MAC; via the gateway the frame goes to the gateway's MAC ([Ethernet, ARP and switching](topic:ethernet-arp)).

Nothing checks that neighbours agree on the prefix, so a wrong mask fails confusingly.

### Ranges that are not ordinary public addresses

IANA keeps a registry of special-purpose blocks, each flagged for whether it may be a source, a destination, forwarded by routers, and reachable globally [@rfc6890] [@iana-ipv4-special]. Worth recognising on sight:

| Block | Name | What it means in practice |
|---|---|---|
| `0.0.0.0/8` | This network | `0.0.0.0` is valid only as a source while a host is learning its address [@rfc1122] |
| `10.0.0.0/8`, `172.16.0.0/12` (172.16 – 172.31), `192.168.0.0/16` | Private-Use | RFC 1918 [@rfc1918] |
| `100.64.0.0/10` | Shared Address Space | Carrier-grade NAT; not public, not RFC 1918 [@rfc6598] |
| `127.0.0.0/8` | Loopback | The whole /8; must never appear outside a host [@rfc1122] |
| `169.254.0.0/16` | Link Local | Self-assigned; routers must not forward it [@rfc3927] |
| `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24` | Documentation | Not valid as source or destination [@iana-ipv4-special] |
| `224.0.0.0/4` | Multicast | Never a host's own address; `224.0.0.0/24` stays on the link [@rfc5771] |
| `255.255.255.255/32` | Limited Broadcast | Everyone on this link; never forwarded [@rfc1122] |

**Private and shared.** RFC 1918 routes must not be advertised between enterprises or to the internet; a private address reaches the internet only through [NAT](topic:nat). Merging two private networks may force renumbering [@rfc1918]. `100.64.0.0/10` lets ISPs number between their carrier-grade NAT and customers without colliding with the customer's RFC 1918 range [@rfc6598]; AWS also permits it as an additional VPC CIDR [@aws-vpc-cidr].

**Link-local.** A host with no configured address picks one in `169.254.1.0` – `169.254.254.255` and probes with ARP to check nobody else has it [@rfc3927]; on an interface you expected DHCP to configure, it means configuration failed. On EC2, `169.254.169.254` is the instance metadata service and `169.254.169.253` the VPC resolver [@aws-ec2-addressing].

### What a cloud VPC changes

On AWS:

- A VPC's IPv4 block, and each subnet's, must be between /16 and /28 [@aws-vpc-cidr] [@aws-subnet-sizing].
- Every subnet loses five addresses, not two: the first four and the last. In `10.0.0.0/24`: `.0` network, `.1` VPC router, `.2` DNS, `.3` future use, `.255` broadcast (unsupported but reserved) [@aws-subnet-sizing]. Usable is 2^(32−N) − 5: 11 in a /28, 251 in a /24.
- An associated block cannot be grown or shrunk; you can add further blocks, within restrictions [@aws-vpc-cidr].

## Practical examples

### Worked calculations

**`10.20.37.200/20`.** Third octet, block size 16; 37 rounds down to 32. Network `10.20.32.0`, broadcast `10.20.47.255`, hosts `.32.1` – `.47.254`, 4,094 usable, mask `255.255.240.0`.

**`10.0.0.77/28` as an AWS subnet.** Fourth octet, block size 16. 77 rounds down to 64. Subnet `10.0.0.64/28` spans `.64` – `.79`; AWS reserves `.64` – `.67` and `.79`, leaving 11 [@aws-subnet-sizing].

Check with Python's standard library:

```
$ python3 -c "import ipaddress as i; n=i.ip_interface('10.20.37.200/20').network; \
  print(n, n.netmask, n.broadcast_address, n.num_addresses)"
10.20.32.0/20 255.255.240.0 10.20.47.255 4096
```

### An address plan for environments, VPCs and AZs

Goal: four AWS environments, three AZs each, connected to each other and an office VPN. Work top-down so every level is one aligned block.

**Organisation:** `10.8.0.0/13` (eight /16s, `10.8.0.0` – `10.15.255.255`); one rule for it means "all our cloud networks". **One /16 per VPC:** `10.8.0.0/16` dev, `10.9.0.0/16` staging, `10.10.0.0/16` prod, `10.11.0.0/16` shared, `10.12.0.0/14` unallocated.

**One /18 per AZ.** A /16 is four /18s: three AZs take three, the fourth stays free. Inside each, allocate tiers largest first so every block stays on its boundary, for example in AZ a of prod a /19 for private app (`10.10.0.0/19`), a /20 for data (`10.10.32.0/20`) and a /22 for public (`10.10.48.0/22`).

Why the plan holds up:

- **Nothing overlaps**, so any two VPCs can be peered. AWS refuses to peer VPCs whose blocks match or overlap, and the refusal applies if any one of several associated blocks overlaps, even one you do not intend to use [@aws-peering-basics].
- **Every level summarises**: "all of prod" is one /16, "prod, AZ b" one /18.
- **Spare space exists**, because a block cannot be resized, only supplemented [@aws-vpc-cidr].
- **It avoids ranges other things default to.** AWS advises against `172.17.0.0/16` for VPCs [@aws-vpc-cidr]; Docker's default pools are `172.17.0.0/16` through `172.31.255.255` plus `192.168.0.0/16` [@docker-networking].

## Failure modes

| Symptom | Cause | How to confirm |
|---|---|---|
| Peering request fails, or a secondary CIDR cannot be added | VPC blocks match or overlap [@aws-peering-basics] | List every CIDR associated with both VPCs, including secondary ones |
| After joining two networks, some destinations reach the wrong machine or nothing | Both sides use the same private range [@rfc1918] | Compare prefixes; `ip route get <dst>` shows the local route winning |
| From a Docker host only, one internal range is unreachable | a Docker bridge subnet contains the remote range, so those addresses look on-link [@docker-networking] | `ip route` shows a `172.x` or `192.168.x` route on `docker0` or `br-…` covering the destination |
| Host reaches the internet and its gateway but not some hosts in its "own" range | Mask too short (/16 on a /24 network): remote addresses look on-link, so no gateway is used [@rfc1122] | `ip -br addr` prefix versus the real subnet; `ip route get` shows no `via` for a host that is actually remote |
| Subnet "full" below nominal size | Five addresses reserved [@aws-subnet-sizing] and no headroom | Compare free count with 2^(32−N) − 5 |
| Interface has a `169.254.x.x` address | No address was configured, so the host self-assigned a link-local one [@rfc3927] | `ip -br addr`; then investigate DHCP ([DHCP](topic:dhcp)) |
| Allow-listing a partner by an address in `10.x`, `172.16–31.x` or `192.168.x` does nothing | Private addresses are not carried across the internet [@rfc1918]; the partner sees your NAT's public address | Check the source address the far end actually logs |

A mask that is too long (/25 on a /24 network) is usually invisible: traffic to the other half detours through the gateway, which may send an ICMP Redirect [@rfc1122].

## Trade-offs

**VPC size.** A /16 per VPC rarely runs out, but a /13 holds only eight. Smaller VPCs conserve space at the cost of secondary blocks, which the platform restricts [@aws-vpc-cidr]. Pod addressing changes sizing; see [Kubernetes networking](topic:kubernetes-networking).

**Which private block.** `10.0.0.0/8` has room for a hierarchical plan; `172.16.0.0/12` and `192.168.0.0/16` collide with Docker's defaults [@docker-networking]. RFC 1918 suggests choosing at random within private space to lower collision odds [@rfc1918]: in practice, not `10.0.0.0/16`, the first thing everyone picks.

**Subnet size.** Few large subnets are easier to operate; exhaustion is an outage. Use small ones when the prefix is a security boundary ([security groups and network ACLs](topic:cloud-firewalls)).

**Living with an overlap.** Renumber one side (correct, expensive), translate between them ([NAT](topic:nat), which adds state and hides sources), or avoid network-level connectivity with private endpoints ([connecting cloud networks](topic:cloud-connectivity)).

## Troubleshooting

When a host cannot reach an address and you suspect addressing rather than a firewall:

1. **Read the host's address and prefix** (`ip -br addr`) and compare the computed network with the subnet it should be in. A `169.254.x.x` address means it was never configured.
2. **Ask the kernel** (`ip route get <destination>`). No `via` means it believes the destination is on-link; `via X` means gateway X [@man-ip-route]. Check against the real topology.
3. **Check which interface won.** `docker0`, a `br-…` bridge or a VPN interface means a more specific local prefix has captured the destination; `ip route` lists candidates.
4. **Classify the destination.** `127.x` and `169.254.x` never leave the host or link; a private one needs a private path end to end, and the reply must route back.
5. **In a VPC,** confirm every CIDR associated with each VPC, then see [VPC fundamentals](topic:vpc-fundamentals).

If addressing is consistent, suspect [routes](topic:ip-routing) and filtering.

## Related topics

- [IP routing and forwarding](topic:ip-routing): route tables and longest-prefix match.
- [Ethernet, ARP and switching](topic:ethernet-arp): how on-link delivery finds a MAC address.
- [NAT](topic:nat): how private addresses reach the internet and how overlaps are papered over.
- [VPC fundamentals](topic:vpc-fundamentals): subnets, route tables and gateways built on these CIDRs.
- [Connecting cloud networks](topic:cloud-connectivity) and [VPNs and tunnelling](topic:vpn-tunneling): where overlapping ranges block.
- [Container networking](topic:container-networking): the bridges behind the Docker collision.
- [IPv6](topic:ipv6): the same prefix logic without scarcity.

Defer: classful addressing (class A/B/C) beyond knowing that CIDR replaced it, and exam-style variable-length subnetting drills.
