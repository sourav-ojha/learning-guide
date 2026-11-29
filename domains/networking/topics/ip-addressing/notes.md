---
domain: networking
topic: ip-addressing
type: notes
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
    section: "2.3 Function Description (Addressing)"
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
    section: "3 Private Address Space; 4 Advantages and Disadvantages"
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
    section: "4 Use of Shared CGN Space"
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
  - id: iana-ipv4-special
    title: "IANA IPv4 Special-Purpose Address Registry"
    url: https://www.iana.org/assignments/iana-ipv4-special-registry/iana-ipv4-special-registry.xhtml
    org: IANA
    accessed: 2026-11-30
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
    section: "IPv4 VPC CIDR blocks; Manage IPv4 CIDR blocks for a VPC"
    kind: official-docs
  - id: aws-peering-basics
    title: "Amazon VPC Peering Guide: How VPC peering connections work"
    url: https://docs.aws.amazon.com/vpc/latest/peering/vpc-peering-basics.html
    org: AWS
    accessed: 2026-11-30
    section: "VPC peering limitations"
    kind: official-docs
  - id: docker-networking
    title: "Docker Engine documentation: Networking overview"
    url: https://docs.docker.com/engine/network/
    org: Docker
    accessed: 2026-11-30
    section: "Subnet allocation"
    kind: official-docs
---

## Core ideas

- An IPv4 address is a 32-bit number written as four decimal octets [@rfc791].
- `/N` (CIDR) says the first N bits name the network and the remaining 32 − N bits name hosts in it. Class A/B/C boundaries are obsolete [@rfc4632].
- A host uses its own prefix for one decision per packet: destination in my prefix means deliver directly, anything else goes to the gateway [@rfc1122].
- Prefixes are aligned blocks: two prefixes are disjoint or nested, never partially overlapping.
- Private ranges are free to use and therefore not unique. Overlap is harmless until two networks are connected, then it is blocking [@rfc1918].

## Key mechanisms

- **Size.** A /N holds 2^(32−N) addresses [@rfc4632]. Host bits all-zero is the network address and all-one is the subnet broadcast, so a conventional subnet has 2^(32−N) − 2 usable hosts [@rfc1122] [@rfc3021].
- **Mental subnetting.** Find the octet the prefix ends in; block size = 2^(8 − bits used in that octet) = 256 − mask octet. Round that octet down to a multiple of the block size for the network; add block size − 1 and fill later octets with 255 for the broadcast.

| Bits used in octet | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Block size | 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 |
| Mask octet | 128 | 192 | 224 | 240 | 248 | 252 | 254 | 255 |

- **Example.** `10.20.37.200/20`: third octet, 4 bits, block 16, 37 rounds to 32. Network `10.20.32.0`, broadcast `10.20.47.255`, 4,096 addresses.
- **Local or remote.** The host masks its own address and the destination with its own mask. Equal: on the connected network, deliver directly. Different: send to a gateway [@rfc1122]. Nothing verifies that neighbours share the same mask.
- **Longest match.** When several prefixes contain a destination, the longest wins; `0.0.0.0/0` contains everything and so acts as the default [@rfc4632]. Detail in [IP routing](topic:ip-routing).
- **Overlap test.** Take the shorter prefix length; if both networks round down to the same value at that length, one contains the other.

## Facts worth remembering

| Fact | Value |
|---|---|
| Private (RFC 1918) | `10.0.0.0/8`, `172.16.0.0/12` (172.16 – 172.31), `192.168.0.0/16` [@rfc1918] |
| Shared / CGN | `100.64.0.0/10` (100.64 – 100.127); not RFC 1918, not public [@rfc6598] |
| Loopback | `127.0.0.0/8`, the whole block; must not appear outside a host [@rfc1122] |
| Link-local | `169.254.0.0/16`; self-assigned, never forwarded by routers [@rfc3927] |
| Documentation | `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24` [@iana-ipv4-special] |
| Reserved | `240.0.0.0/4`; limited broadcast `255.255.255.255` [@iana-ipv4-special] |
| /31 | Two addresses, both usable on a point-to-point link [@rfc3021] |
| AWS VPC and subnet size | /16 to /28 [@aws-vpc-cidr] [@aws-subnet-sizing] |
| AWS reserved per subnet | 5: first four and last. Usable = 2^(32−N) − 5, so a /28 gives 11, a /24 gives 251 [@aws-subnet-sizing] |
| AWS resizing | An associated block cannot grow or shrink; only additional blocks can be added [@aws-vpc-cidr] |
| AWS peering | Refused if any associated blocks match or overlap [@aws-peering-basics] |
| Docker default pools | `172.17.0.0/16` through `172.31.255.255`, plus `192.168.0.0/16` [@docker-networking] |

## Common misconceptions

- **"172.x is private."** Only 172.16 through 172.31 [@rfc1918]. `172.32.0.1` is a public address.
- **"A /24 gives 256 hosts."** 254 conventionally, 251 in an AWS subnet [@aws-subnet-sizing].
- **"127.0.0.1 is the loopback address."** All of `127.0.0.0/8` is loopback [@rfc1122].
- **"Private means secure."** Private means not globally routed [@rfc1918]. Reachability inside the private network is decided by routes and filters.
- **"100.64.x.x is just more private space."** It is reserved for service-provider NAT [@rfc6598]; using it internally can collide with a carrier's network.
- **"The subnet mask is a property of the network."** Each host applies its own configured mask; a wrong one fails only for some destinations.

## Practical implications

- Plan top-down in aligned blocks: organisation supernet, a block per environment or VPC, a block per AZ, then tiers. Every level then summarises to one prefix for routes and firewall rules.
- Assume every network will eventually be connected to another. Do not reuse ranges across environments, and avoid `10.0.0.0/16`, `172.17.0.0/16` [@aws-vpc-cidr] and `192.168.0.0/16`.
- Size subnets with headroom; on AWS a block cannot be resized later [@aws-vpc-cidr].
- Debug with `ip -br addr` (what prefix does the host think it has) and `ip route get <dst>` (on-link or via a gateway, and on which interface).
- On Docker hosts, check for bridge subnets that shadow real internal ranges; change `default-address-pools` if they do [@docker-networking].
- A `169.254.x.x` interface address means configuration failed [@rfc3927].

## Terminology

| Term | Meaning |
|---|---|
| Prefix / CIDR block | An address plus a length `/N`: a contiguous, aligned range of 2^(32−N) addresses |
| Netmask | The prefix length written as 32 bits: N ones then zeros (`/20` = `255.255.240.0`) |
| Network address | The prefix with all host bits zero |
| Broadcast address | The prefix with all host bits one |
| On-link | A destination inside the host's own prefix, delivered without a gateway |
| Default gateway | The router a host sends everything that is not on-link to |
| Supernet / summary | A shorter prefix that covers several longer ones |
