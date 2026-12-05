---
domain: networking
topic: ip-addressing
type: notes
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
    section: "2.3 Function Description (Addressing)"
    kind: spec
  - id: rfc4632
    title: "RFC 4632: Classless Inter-domain Routing (CIDR): The Internet Address Assignment and Aggregation Plan"
    url: https://www.rfc-editor.org/rfc/rfc4632
    org: IETF
    author: V. Fuller, T. Li
    published: 2006-08
    accessed: 2026-12-02
    section: "3.1 Basic Concept and Prefix Notation; 5.1 Rules for Route Advertisement"
    kind: spec
    anchors:
      - quote: "the change from Class A/B/C network numbers to classless prefixes is to make explicit which bits in a 32-bit IPv4 address are interpreted as the network number"
        supports: "CIDR makes the network/host bit split explicit, replacing class A/B/C"
      - quote: "Forwarding in the Internet is done on a longest-match basis"
        supports: "longest prefix wins in forwarding"
  - id: rfc1122
    title: "RFC 1122: Requirements for Internet Hosts -- Communication Layers"
    url: https://www.rfc-editor.org/rfc/rfc1122
    org: IETF
    author: R. Braden (Ed.)
    published: 1989-10
    accessed: 2026-12-02
    section: "3.2.1.3 Addressing; 3.3.1 Routing Outbound Datagrams"
    kind: spec
    anchors:
      - quote: "Internal host loopback address. Addresses of this form MUST NOT appear outside a host"
        supports: "All of 127/8 is loopback and must not leave the host"
  - id: rfc1918
    title: "RFC 1918: Address Allocation for Private Internets"
    url: https://www.rfc-editor.org/rfc/rfc1918
    org: IETF
    author: Y. Rekhter, B. Moskowitz, D. Karrenberg, G. J. de Groot, E. Lear
    published: 1996-02
    accessed: 2026-12-02
    section: "3 Private Address Space; 4 Advantages and Disadvantages"
    kind: spec
    anchors:
      - quote: "172.16.0.0 - 172.31.255.255 (172.16/12 prefix)"
        supports: "172.16.0.0/12 is 172.16 through 172.31"
      - quote: "it is strongly recommended that an organization using private IP addresses choose randomly from the reserved pool"
        supports: "RFC 1918 strongly recommends random choice"
      - quote: "routing information about private networks shall not be propagated on inter-enterprise links"
        supports: "private space is not globally routed"
      - quote: "it may require renumbering when merging several private internets into a single private internet"
        supports: "Merging private networks may force renumbering"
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
    anchors:
      - quote: "The Shared Address Space address range is 100.64.0.0/10"
        supports: "shared space is 100.64.0.0/10"
      - quote: "Shared Address Space is distinct from RFC 1918 private address space because it is intended for use on Service Provider networks"
        supports: "not RFC 1918; for service provider use"
      - quote: "It is anticipated that Service Providers will use this Shared Address Space to number the interfaces that connect CGN devices to Customer Premises Equipment"
        supports: "Shared space is anticipated for numbering CGN-to-CPE interfaces"
  - id: rfc3927
    title: "RFC 3927: Dynamic Configuration of IPv4 Link-Local Addresses"
    url: https://www.rfc-editor.org/rfc/rfc3927
    org: IETF
    author: S. Cheshire, B. Aboba, E. Guttman
    published: 2005-05
    accessed: 2026-11-30
    section: "2.1 Link-Local Address Selection; 2.7 Link-Local Packets Are Not Forwarded"
    kind: spec
    anchors:
      - quote: "MUST NOT be sent to any router for forwarding, and any network device receiving such a packet MUST NOT forward it"
        supports: "link-local packets are never forwarded"
      - quote: "an IPv4 address within the 169.254/16 prefix that is valid for communication with other devices connected to the same physical"
        supports: "169.254/16 is self-configured link-local space"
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
    anchors:
      - quote: "The allowed IPv4 CIDR block size for a subnet is between a /28 netmask and /16 netmask"
        supports: "AWS subnet size /16 to /28"
      - quote: "The first four IP addresses and the last IP address in each subnet CIDR block are not available for your use"
        supports: "AWS reserves 5 addresses per subnet: first four and last"
  - id: aws-vpc-cidr
    title: "Amazon VPC User Guide: VPC CIDR blocks"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/vpc-cidr-blocks.html
    org: AWS
    accessed: 2026-12-02
    section: "IPv4 VPC CIDR blocks; Manage IPv4 CIDR blocks for a VPC"
    kind: official-docs
    anchors:
      - quote: "The allowed block size is between a /16 netmask (65,536 IP addresses) and /28 netmask (16 IP addresses)"
        supports: "VPC IPv4 block must be between /16 and /28"
  - id: aws-peering-basics
    title: "Amazon VPC Peering Guide: How VPC peering connections work"
    url: https://docs.aws.amazon.com/vpc/latest/peering/vpc-peering-basics.html
    org: AWS
    accessed: 2026-11-30
    section: "VPC peering limitations"
    kind: official-docs
    anchors:
      - quote: "You cannot create a VPC peering connection between VPCs that have matching or overlapping IPv4 or IPv6 CIDR blocks"
        supports: "Peering refused for overlapping CIDRs"
      - quote: "you can't create a VPC peering connection if any of the CIDR blocks overlap, even if you intend to use only the non-overlapping CIDR blocks"
        supports: "Peering is refused if any one of several IPv4 CIDR blocks overlaps"
  - id: docker-networking
    title: "Docker Engine documentation: Networking overview"
    url: https://docs.docker.com/engine/network/
    org: Docker
    accessed: 2026-11-30
    section: "Subnet allocation"
    kind: official-docs
    anchors:
      - quote: "Docker's built-in default is equivalent to: { \"default-address-pools\" : [ { \"base\" : \"172.17.0.0/16\""
        supports: "Docker default address pools start at 172.17.0.0/16"
      - quote: "{ \"base\" : \"172.28.0.0/14\" , \"size\" : 16 }, { \"base\" : \"192.168.0.0/16\" , \"size\" : 20 } ] }"
        supports: "The default pool list ends with 172.28.0.0/14 (to 172.31.255.255) and 192.168.0.0/16"
      - quote: "{ \"base\" : \"192.168.0.0/16\" , \"size\" : 20 }"
        supports: "Docker default pools include 192.168.0.0/16"
      - quote: "These pools can be configured in /etc/docker/daemon.json"
        supports: "default pools are configurable via default-address-pools"
---

## Core ideas

- `/N` (CIDR) on a 32-bit address [@rfc791] says the first N bits name the network and the remaining 32 − N bits name hosts in it. Class A/B/C boundaries are obsolete [@rfc4632].
- A host uses its own prefix for one decision per packet: destination in my prefix means deliver directly, anything else goes to the gateway [@rfc1122].
- Aligned prefixes are disjoint or nested, never partially overlapping (a consequence of alignment, not a stated rule).
- Private ranges are free to use and therefore not unique. Overlap is harmless while the networks stay separate; merging private networks may force renumbering [@rfc1918].

## Key mechanisms

- **Size.** A /N holds 2^(32−N) addresses [@rfc4632]. Host bits all-zero is the network address and all-one is the subnet broadcast, so a conventional subnet has 2^(32−N) − 2 usable hosts [@rfc1122] [@rfc3021].
- **Mental subnetting.** Block size in the octet where the prefix ends = 256 − mask octet. Round that octet down to a multiple of it for the network; add block size − 1 and fill later octets with 255 for the broadcast.

- **Local or remote.** The host masks its own address and the destination with its own mask. Equal: on the connected network, deliver directly. Different: send to a gateway [@rfc1122]. Nothing verifies that neighbours share the same mask.
- **Longest match.** The longest containing prefix wins; `0.0.0.0/0` is the default [@rfc4632].

## Facts worth remembering

| Fact | Value |
|---|---|
| Private (RFC 1918) | `10.0.0.0/8`, `172.16.0.0/12` (172.16 – 172.31), `192.168.0.0/16` [@rfc1918] |
| Shared / CGN | `100.64.0.0/10` (100.64 – 100.127); not RFC 1918, not public [@rfc6598] |
| Link-local | `169.254.0.0/16`; self-assigned, never forwarded by routers [@rfc3927] |
| Documentation | `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24` [@iana-ipv4-special] |
| /31 | Two addresses, both usable on a point-to-point link [@rfc3021] |
| AWS VPC and subnet size | /16 to /28 [@aws-vpc-cidr] [@aws-subnet-sizing] |
| AWS reserved per subnet | 5: first four and last. Usable = 2^(32−N) − 5, so a /28 gives 11, a /24 gives 251 [@aws-subnet-sizing] |
| AWS resizing | An associated block cannot grow or shrink; only additional blocks can be added [@aws-vpc-cidr] |
| AWS peering | Refused if any associated blocks match or overlap [@aws-peering-basics] |
| Docker default pools | `172.17.0.0/16` through `172.31.255.255`, plus `192.168.0.0/16` [@docker-networking] |

## Common misconceptions

- **"172.x is private."** Only 172.16 through 172.31 [@rfc1918]. `172.32.0.1` is a public address.
- **"A /24 gives 256 hosts."** 254 conventionally, 251 on AWS [@aws-subnet-sizing].
- **"127.0.0.1 is the loopback address."** All of `127.0.0.0/8` is loopback [@rfc1122].
- **"Private means secure."** Private means not globally routed; reachability is decided by routes and filters [@rfc1918].
- **"100.64.x.x is just more private space."** It is Shared Address Space for service-provider networks, anticipated for numbering carrier-grade NAT (CGN) to customer links [@rfc6598].
- **"The subnet mask is a property of the network."** Each host applies its own configured mask; a wrong one fails only for some destinations.

## Practical implications

- Plan top-down in aligned blocks (organisation, VPC, AZ, tier) so every level summarises to one prefix.
- Assume every network will eventually be connected to another. Do not reuse ranges across environments, and avoid `10.0.0.0/16`, `172.17.0.0/16` (some AWS services use it [@aws-vpc-cidr]) and `192.168.0.0/16`.
- Size subnets with headroom; on AWS a block cannot be resized [@aws-vpc-cidr].
- On Docker hosts, check for bridge subnets that shadow real internal ranges; change `default-address-pools` if they do [@docker-networking].
- A `169.254.x.x` interface address is self-assigned link-local [@rfc3927]; it usually means no other address configuration was available (inference).

## Terminology

| Term | Meaning |
|---|---|
| Prefix / CIDR block | Address plus `/N`: an aligned range of 2^(32−N) addresses |
| Netmask | The prefix length written as 32 bits: N ones then zeros (`/20` = `255.255.240.0`) |
| On-link | A destination inside the host's own prefix, delivered without a gateway |
| Supernet / summary | A shorter prefix that covers several longer ones |
