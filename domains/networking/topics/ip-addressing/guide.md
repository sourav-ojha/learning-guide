---
domain: networking
topic: ip-addressing
type: guide
title: IP addressing and subnetting
updated: 2026-11-30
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

An address plus a prefix length answers the question every host asks about every packet: is the destination my neighbour, and if not, who gets it. Many network tickets that are not DNS or a firewall rule come down to that arithmetic:

- A security group rule for `10.0.0.0/8` meant to cover one VPC.
- Peering rejected, or a VPN black-holing traffic, because two networks picked the same range.
- A /27 subnet exhausted during a scale-out, with five addresses kept by the platform.
- A container host that cannot reach one internal service because Docker claimed its range for a bridge.

## How it works

### An address is 32 bits, written as four octets

IPv4 source and destination addresses are fixed 32-bit header fields [@rfc791]. Dotted-decimal notation writes each of the four bytes in decimal, so every octet is 0 to 255 and `10.20.37.200` is just one 32-bit number. RFC 791 separates names (what), addresses (where) and routes (how to get there) [@rfc791]; DNS owns the first and [IP routing](topic:ip-routing) the last.

### A prefix splits the address into network and host bits

CIDR notation appends `/N`, 0 to 32, meaning the first N bits are the network part and the remaining 32 − N bits identify hosts inside it [@rfc4632]. CIDR replaced the fixed class A/B/C boundaries, so the split can fall on any bit [@rfc4632]; classes are history and can be ignored. The same information written as a netmask has N one-bits followed by zeros: /16 is `255.255.0.0`, /13 is `255.248.0.0` [@rfc4632].

A prefix of length N contains 2^(32−N) addresses [@rfc4632]:

| Prefix | Addresses | Mask | Where you see it |
|---|---|---|---|
| /32 | 1 | 255.255.255.255 | A single host; security group rule for one IP |
| /28 | 16 | 255.255.255.240 | Smallest AWS VPC or subnet |
| /24 | 256 | 255.255.255.0 | Typical small subnet |
| /20 | 4,096 | 255.255.240.0 | Typical cloud workload subnet |
| /16 | 65,536 | 255.255.0.0 | Largest AWS VPC block |
| /8 | 16,777,216 | 255.0.0.0 | `10.0.0.0/8` |
| /0 | 4,294,967,296 | 0.0.0.0 | Everything; the default route |

Within a conventional subnet, two addresses are not assignable to hosts: host bits all zero names the network itself, and host bits all one is the directed broadcast address for the subnet [@rfc1122] [@rfc3021]. Usable hosts are therefore 2^(32−N) − 2. The exception is /31: on a point-to-point link both addresses are treated as hosts, because a link with two ends has no use for a broadcast address [@rfc3021].

A prefix is canonical only when its host bits are zero: `10.20.37.200/20` is a host in the network `10.20.32.0/20`. The AWS API silently rewrites non-canonical input [@aws-vpc-cidr].

### Subnet arithmetic without a calculator

Only one octet is ever interesting: the one the prefix boundary falls inside. Octets before it are fully network, octets after it are fully host.

1. **Find the interesting octet.** /1 to /8 is the first, /9 to /16 the second, /17 to /24 the third, /25 to /32 the fourth.
2. **Find the block size** in that octet: 2^(8 − bits used in that octet). Equivalently, 256 minus the mask octet.
3. **Round the address's octet down** to a multiple of the block size. That is the network; later octets are 0.
4. **Add block size − 1** in that octet and set later octets to 255. That is the broadcast address.
5. First host is network + 1, last host is broadcast − 1.

| Bits used in the octet | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Prefix (4th / 3rd / 2nd octet) | /25 /17 /9 | /26 /18 /10 | /27 /19 /11 | /28 /20 /12 | /29 /21 /13 | /30 /22 /14 | /31 /23 /15 | /32 /24 /16 |
| Block size | 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 |
| Mask octet | 128 | 192 | 224 | 240 | 248 | 252 | 254 | 255 |

Memorise the block-size row (halving from 128); worked examples are under Practical examples. Two consequences follow. Subnets can only start on multiples of their block size, so `10.0.10.0/20` is not a valid network (10 is not a multiple of 16). And every prefix splits into exactly two prefixes one bit longer: a /16 is two /17s, four /18s, sixteen /20s, 256 /24s.

### Containment and overlap

Prefixes are aligned blocks, so two prefixes are either disjoint or nested, never partially overlapping. To test, take the shorter prefix length and check whether both addresses round down to the same network at that length. `172.17.0.0/16` sits inside `172.16.0.0/12` because at /12 (second octet, block size 16) 17 rounds down to 16.

When several prefixes contain a destination, forwarding uses the longest one [@rfc4632]. That is why `0.0.0.0/0`, which contains every address, works as a default: any more specific route wins over it [@rfc4632]. The mechanics belong to [IP routing](topic:ip-routing); here it means a more specific prefix inside a range you thought was yours quietly takes that slice of traffic.

### On-link or via the gateway

A host with address `10.10.3.7/24` sending to some destination applies its own mask to both its address and the destination. If the network bits match, the destination is on the directly connected network and the packet is delivered to it directly; if not, the destination is reachable only through a gateway, and the host sends the packet to its default gateway instead [@rfc1122].

```
host 10.10.3.7/24, default gateway 10.10.3.1

dst 10.10.3.200 -> 10.10.3.0/24 == mine    -> deliver on-link
dst 10.10.7.20  -> 10.10.7.0/24 != mine    -> send to 10.10.3.1
dst 8.8.8.8     -> no match                -> send to 10.10.3.1
```

On Linux this is not a special case but two routes: a connected route for the interface's prefix, which the kernel gives link scope because it has no gateway, and a default route with one [@man-ip-route]. "Deliver on-link" means resolving the destination's own MAC address; "send to the gateway" means the IP destination is unchanged but the frame goes to the gateway's MAC, covered in [Ethernet, ARP and switching](topic:ethernet-arp).

The decision uses only the host's own configured prefix. Nothing checks that neighbours agree on it, which is why a wrong mask fails so confusingly (see Failure modes).

### Ranges that are not ordinary public addresses

IANA keeps a registry of special-purpose blocks, each flagged for whether it may be a source, a destination, forwarded by routers, and reachable globally [@rfc6890] [@iana-ipv4-special]. The ones worth recognising on sight:

| Block | Range | Name | What it means in practice |
|---|---|---|---|
| `0.0.0.0/8` | 0.0.0.0 – 0.255.255.255 | This network | `0.0.0.0` is valid only as a source while a host is learning its address [@rfc1122]; as a bind address see [sockets](topic:sockets-ports) |
| `10.0.0.0/8` | 10.0.0.0 – 10.255.255.255 | Private-Use | RFC 1918; 16,777,216 addresses [@rfc1918] |
| `100.64.0.0/10` | 100.64.0.0 – 100.127.255.255 | Shared Address Space | Carrier-grade NAT, between an ISP's NAT and customers; not public, and not RFC 1918 either [@rfc6598] |
| `127.0.0.0/8` | 127.0.0.0 – 127.255.255.255 | Loopback | The whole /8, not only 127.0.0.1; must never appear outside a host [@rfc1122] |
| `169.254.0.0/16` | 169.254.0.0 – 169.254.255.255 | Link Local | Self-assigned when nothing else configures the interface; routers must not forward it [@rfc3927] |
| `172.16.0.0/12` | 172.16.0.0 – 172.31.255.255 | Private-Use | RFC 1918; 1,048,576 addresses [@rfc1918] |
| `192.168.0.0/16` | 192.168.0.0 – 192.168.255.255 | Private-Use | RFC 1918; 65,536 addresses [@rfc1918] |
| `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24` | | Documentation (TEST-NET-1/2/3) | For examples and docs; not valid as source or destination [@iana-ipv4-special] |
| `224.0.0.0/4` | 224.0.0.0 – 239.255.255.255 | Multicast | Group addresses, never a host's own address; `224.0.0.0/24` stays on the link [@rfc5771] |
| `255.255.255.255/32` | | Limited Broadcast | Everyone on this link; never forwarded [@rfc1122] |

**Private (RFC 1918).** Anyone may use these without coordination, which is exactly why they are not unique: routes for them must not be advertised between enterprises or to the internet, and ISPs are expected to filter them [@rfc1918]. A private address reaches the internet only through [NAT](topic:nat). The uniqueness problem returns the moment two private networks are joined, and RFC 1918 itself warns that merging them may force renumbering [@rfc1918].

**Shared address space.** `100.64.0.0/10` exists so ISPs can number the network between their carrier-grade NAT and customer routers without colliding with whatever RFC 1918 range the customer uses [@rfc6598]. A traceroute hop in this range usually means you are behind such a NAT, though clouds and overlay networks also use the range internally: AWS permits blocks from this range as additional VPC CIDRs [@aws-vpc-cidr].

**Link-local.** A host with no configured address picks a pseudo-random one in `169.254.1.0` – `169.254.254.255` and probes with ARP to check nobody else has it [@rfc3927]. On an interface you expected DHCP to configure, it means configuration failed. Clouds reuse the block for host-local services because it is guaranteed never to be routed: on EC2, `169.254.169.254` is the instance metadata service and `169.254.169.253` the VPC resolver, answered by the underlying host rather than forwarded according to your routes [@aws-ec2-addressing].

### What a cloud VPC changes

The arithmetic is unchanged; the reservations differ on AWS:

- A VPC's IPv4 block, and each subnet's, must be between /16 and /28 [@aws-vpc-cidr] [@aws-subnet-sizing].
- Every subnet loses five addresses, not two: the first four and the last. In `10.0.0.0/24` those are `.0` (network), `.1` (VPC router), `.2` (reserved for DNS), `.3` (reserved for future use) and `.255` (broadcast, which VPCs do not support but still reserve) [@aws-subnet-sizing]. Usable addresses are 2^(32−N) − 5: 11 in a /28, 251 in a /24, 4,091 in a /20.
- An associated block cannot be grown or shrunk. You can associate additional blocks, subject to restrictions on which ranges may be combined, but the primary block is permanent [@aws-vpc-cidr].

## Practical examples

### Worked calculations

**`10.20.37.200/20`.** Third octet, 4 bits used, block size 16. 37 rounds down to 32. Network `10.20.32.0`, broadcast `10.20.47.255` (32 + 15), hosts `10.20.32.1` – `10.20.47.254`. 2^12 = 4,096 addresses, 4,094 usable, mask `255.255.240.0`.

**`192.168.5.130/26`.** Fourth octet, 2 bits used, block size 64. Multiples: 0, 64, 128, 192. 130 rounds down to 128. Network `192.168.5.128`, broadcast `192.168.5.191`, hosts `.129` – `.190`, 62 usable.

**`172.20.200.9/13`.** Second octet, 5 bits used, block size 8. 20 rounds down to 16. Network `172.16.0.0`, broadcast `172.23.255.255`, 2^19 = 524,288 addresses.

**`10.0.0.77/28` as an AWS subnet.** Fourth octet, block size 16. 77 rounds down to 64. Subnet `10.0.0.64/28` spans `.64` – `.79`. AWS reserves `.64`, `.65`, `.66`, `.67` and `.79`, leaving `.68` – `.78`: 11 addresses [@aws-subnet-sizing].

**Is `10.10.130.5` inside `10.10.128.0/18`?** Third octet, block size 64, 130 rounds down to 128. Yes; the /18 runs to `10.10.191.255`.

Checking yourself is one line of Python's standard library:

```
$ python3 -c "import ipaddress as i; n=i.ip_interface('10.20.37.200/20').network; \
  print(n, n.netmask, n.broadcast_address, n.num_addresses)"
10.20.32.0/20 255.255.240.0 10.20.47.255 4096
```

### Seeing the on-link decision

`ip route get` asks the kernel which route it would use for a destination, without sending anything [@man-ip-route]. The output shape below is illustrative, for a host at `10.10.3.7/24`:

```
$ ip -br addr show eth0
eth0    UP    10.10.3.7/24

$ ip route
default via 10.10.3.1 dev eth0
10.10.3.0/24 dev eth0 proto kernel scope link src 10.10.3.7

$ ip route get 10.10.3.200
10.10.3.200 dev eth0 src 10.10.3.7        # no "via": on-link

$ ip route get 10.10.7.20
10.10.7.20 via 10.10.3.1 dev eth0 src 10.10.3.7   # via: gateway
```

### An address plan for environments, VPCs and AZs

Goal: four AWS environments, three availability zones each, to be connected to each other and to an office VPN. Work top-down so every level is one aligned block.

**Level 1, the organisation.** Take `10.8.0.0/13` (second octet block size 8: `10.8.0.0` – `10.15.255.255`), which is eight /16s. One route or firewall rule for `10.8.0.0/13` now means "all of our cloud networks".

**Level 2, one /16 per VPC.**

| Block | Use |
|---|---|
| `10.8.0.0/16` | dev |
| `10.9.0.0/16` | staging |
| `10.10.0.0/16` | prod |
| `10.11.0.0/16` | shared services |
| `10.12.0.0/14` | unallocated (`10.12.0.0` – `10.15.255.255`) |

**Level 3, one /18 per AZ.** A /16 is four /18s (third-octet block size 64). Three AZs take three; the fourth stays free for a fourth AZ or a new subnet tier.

**Level 4, tiers inside each AZ's /18.** For prod:

| Tier | AZ a (`10.10.0.0/18`) | AZ b (`10.10.64.0/18`) | AZ c (`10.10.128.0/18`) | Usable on AWS |
|---|---|---|---|---|
| private app | `10.10.0.0/19` | `10.10.64.0/19` | `10.10.128.0/19` | 8,187 |
| private data | `10.10.32.0/20` | `10.10.96.0/20` | `10.10.160.0/20` | 4,091 |
| public | `10.10.48.0/22` | `10.10.112.0/22` | `10.10.176.0/22` | 1,019 |
| spare | `10.10.52.0/22`, `10.10.56.0/21` | `10.10.116.0/22`, `10.10.120.0/21` | `10.10.180.0/22`, `10.10.184.0/21` | |

Check AZ a: third octet 0–31 (/19), 32–47 (/20), 48–51 (/22), 52–55 and 56–63 spare; together exactly 0–63, the /18. Allocating largest first keeps every block on its own boundary. `10.10.192.0/18` is untouched.

Why the plan holds up:

- **Nothing overlaps at any level**, so any two VPCs can be peered. AWS refuses to peer VPCs whose blocks match or overlap, and the refusal applies if any one of several associated blocks overlaps, even one you do not intend to use [@aws-peering-basics].
- **Every level summarises.** "All of prod" is `10.10.0.0/16`; "prod, AZ b" is `10.10.64.0/18`. Rules and routes stay short and survive new subnets.
- **Spare space exists at every level**, because a block that turns out too small cannot be resized, only supplemented [@aws-vpc-cidr].
- **It avoids ranges other things default to.** AWS advises against `172.17.0.0/16` for VPCs because some of its services use it [@aws-vpc-cidr]. Docker's built-in pools for automatically created networks are `172.17.0.0/16` through `172.31.255.255` plus `192.168.0.0/16` [@docker-networking].

## Failure modes

| Symptom | Cause | How to confirm |
|---|---|---|
| Peering request fails, or a secondary CIDR cannot be added | VPC blocks match or overlap [@aws-peering-basics] | List every CIDR associated with both VPCs, including secondary ones |
| After connecting two networks by VPN or merger, some destinations reach the wrong machine or nothing | Both sides use the same private range; routing cannot work with ambiguous addresses [@rfc1918] | Compare both sides' prefixes; `ip route get <dst>` shows the local route winning |
| From a Docker host only, one internal range is unreachable | Docker picked a bridge subnet from its default pools that contains the remote range, so the host treats those addresses as on-link to the bridge [@docker-networking] | `ip route` shows a `172.x` or `192.168.x` route on `docker0` or `br-…` covering the destination |
| Host reaches the internet and its gateway but not some hosts in its "own" range | Mask too short (for example /16 configured on a /24 network): remote addresses look on-link, so the host tries direct delivery instead of using the gateway [@rfc1122] | `ip -br addr` prefix versus the real subnet; `ip route get` shows no `via` for a host that is actually remote |
| Subnet "full" well below its nominal size; launches or scale-outs fail to get an address | Five addresses per subnet are reserved [@aws-subnet-sizing], and the subnet was sized with no headroom | Compare free address count with 2^(32−N) − 5 |
| Interface has a `169.254.x.x` address | No address was configured, so the host self-assigned a link-local one [@rfc3927] | `ip -br addr`; then investigate DHCP ([DHCP](topic:dhcp)) |
| Allow-listing a partner by an address in `10.x`, `172.16–31.x` or `192.168.x` does nothing | Private addresses are not carried across the internet [@rfc1918]; the partner sees your NAT's public address | Check the source address the far end actually logs |

A mask that is too long (a /25 configured on a /24 network) is usually invisible: traffic to the other half of the subnet detours through the gateway, which forwards it and may send an ICMP Redirect [@rfc1122].

## Trade-offs

**Large or small VPC blocks.** A /16 per VPC is simple and almost never runs out, but a /13 holds only eight of them. Smaller VPCs (/20 to /22) conserve space for organisations with hundreds of accounts, at the cost of adding secondary blocks when a workload grows, which the platform restricts [@aws-vpc-cidr]. Pod addressing changes the sizing; see [Kubernetes networking](topic:kubernetes-networking).

**Which private block.** `10.0.0.0/8` has room for a hierarchical plan. `172.16.0.0/12` and `192.168.0.0/16` collide with Docker's defaults [@docker-networking]. RFC 1918 suggests choosing at random within the private space to lower the odds of a future collision [@rfc1918]; in practice that means not starting at `10.0.0.0/16`, which is the first thing everyone else picks.

**Subnet size.** Few large subnets are easier to operate than many small ones: private space is free and exhaustion is an outage. Small subnets make sense when the prefix is a security boundary; see [security groups and network ACLs](topic:cloud-firewalls).

**Living with an overlap.** Once two overlapping networks must talk, the options are renumbering one side (correct, expensive), translating addresses between them ([NAT](topic:nat), which adds state and hides real sources), or avoiding network-level connectivity with private endpoints ([connecting cloud networks](topic:cloud-connectivity)).

## Troubleshooting

When a host cannot reach an address and you suspect addressing rather than a firewall:

1. **Read the host's own address and prefix.** `ip -br addr`. Compute the network by hand and compare it with the subnet the host is supposed to be in. A `169.254.x.x` address means it was never configured.
2. **Ask the kernel what it will do.** `ip route get <destination>`. No `via` means it believes the destination is on-link on that device; `via X` means it will use gateway X [@man-ip-route]. Decide which should be true from the real topology.
3. **Check which interface won.** If the device is `docker0`, a `br-…` bridge, or a VPN interface when you expected the main interface, a more specific or overlapping local prefix has captured the destination. `ip route` lists the candidates.
4. **Classify the destination.** Private, shared, link-local, loopback, documentation? A `127.x` or `169.254.x` destination never leaves the host or link; a private one needs a private path (peering, VPN) end to end.
5. **Check the far side's view.** The reply must also route back; compare prefixes on both networks.
6. **In a VPC,** confirm the instance's subnet CIDR and every CIDR associated with each VPC involved, then move on to route tables in [VPC fundamentals](topic:vpc-fundamentals).

If addressing is consistent, suspect routes ([IP routing](topic:ip-routing)) and filtering next.

## Related topics

- [IP routing and forwarding](topic:ip-routing): route tables and longest-prefix match, which this topic only uses for the on-link versus gateway decision.
- [Ethernet, ARP and switching](topic:ethernet-arp): how on-link delivery finds a MAC address.
- [NAT](topic:nat): how private addresses reach the internet and how overlaps are papered over.
- [VPC fundamentals](topic:vpc-fundamentals): public and private subnets, route tables and gateways built on these CIDRs.
- [Connecting cloud networks](topic:cloud-connectivity) and [VPNs and tunnelling](topic:vpn-tunneling): where overlapping ranges become blocking.
- [Container networking](topic:container-networking): the bridges behind the Docker collision.
- [IPv6](topic:ipv6): 128-bit addresses, where the same prefix logic applies but scarcity and NAT do not shape the design.

Defer: classful addressing (class A/B/C) beyond knowing that CIDR replaced it, and exam-style variable-length subnetting drills.
