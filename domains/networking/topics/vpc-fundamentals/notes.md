---
domain: networking
topic: vpc-fundamentals
type: notes
title: VPC fundamentals
updated: 2026-12-03
references:
  - id: igw
    title: "Enable internet access for a VPC using an internet gateway"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Internet_Gateway.html
    org: AWS
    accessed: 2026-12-02
    section: "Internet gateway basics"
    kind: official-docs
  - id: route-priority
    title: "Amazon VPC User Guide: How route priority works"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/route-tables-priority.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "most specific route that matches the traffic"
        supports: "Routing uses the most specific (longest prefix) matching route"
  - id: natgw
    title: "NAT gateways (Amazon VPC User Guide)"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/vpc-nat-gateway.html
    org: AWS
    accessed: 2026-12-03
    kind: official-docs
  - id: natgw-basics
    title: "NAT gateway basics (Amazon VPC User Guide)"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-basics.html
    org: AWS
    accessed: 2026-12-03
    kind: official-docs
    anchors:
      - quote: "Each IPv4 address can support up to 55,000 simultaneous connections to each unique destination"
        supports: "NAT gateway limit of 55,000 simultaneous connections per unique destination per IPv4 address"
      - quote: "supports 5 Gbps of bandwidth and automatically scales up to 100 Gbps"
        supports: "NAT gateway bandwidth 5 Gbps, scaling to 100 Gbps"
  - id: subnet-sizing
    title: "Amazon VPC User Guide: Subnet CIDR blocks"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "between a /28 netmask and /16 netmask"
        supports: "IPv4 subnet sizes range from /28 to /16"
      - quote: "The first four IP addresses and the last IP address in each subnet CIDR block are not available for your use"
        supports: "AWS reserves five addresses per subnet (network, router, DNS, future use, broadcast)"
  - id: flow-limits
    title: "Flow log limitations (Amazon VPC User Guide)"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/flow-logs-limitations.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "Traffic to and from 169.254.169.254 for instance metadata"
        supports: "Flow logs do not record instance metadata traffic (among other excluded classes)"
  - id: reachability
    title: "What is Reachability Analyzer?"
    url: https://docs.aws.amazon.com/vpc/latest/reachability/what-is-reachability-analyzer.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
  - id: natgw-regional
    title: "Regional NAT gateways for automatic multi-AZ expansion (Amazon VPC User Guide)"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateways-regional.html
    org: AWS
    accessed: 2026-12-03
    kind: official-docs
    anchors:
      - quote: "up to 60 minutes to expand to a new Availability Zone"
        supports: "Regional NAT gateway expansion to a new AZ can take up to 60 minutes"
      - quote: "up to 32 IP addresses per Availability Zone"
        supports: "Regional NAT gateways support up to 32 addresses per AZ (8 for zonal)"
  - id: whatsnew-regional-nat
    title: "AWS NAT Gateway regional availability (What's New, 19 Nov 2025)"
    url: https://aws.amazon.com/about-aws/whats-new/2025/11/aws-nat-gateway-regional-availability
    org: AWS
    accessed: 2026-12-03
    kind: official-docs
---

## Core ideas

- Public vs private subnet is defined by whether its route table has a route to an internet gateway. [@igw]
- Routing is longest-prefix match; `local` covers the VPC CIDR. [@route-priority]
- Internet reachability over IPv4 needs route plus public/Elastic IP. [@igw]
- Private egress goes through a NAT gateway: standard (zonal) in a public subnet, or regional (spans AZs, no public subnet). [@natgw] [@natgw-basics] [@natgw-regional]
- A subnet is in exactly one AZ (AZ resilience means one subnet and one NAT per AZ).

## Key mechanisms

- IGW: scaled, HA, one-to-one NAT between private and public IPv4. [@igw]
- NAT gateway: outbound-only; source rewritten to NAT private IP, then IGW maps to its Elastic IP. [@natgw]
- Route tie-break: longest prefix, then static over propagated. [@route-priority]
- Reachability Analyzer: static configuration analysis, names the blocking component. [@reachability]

## Facts worth remembering

| Fact | Source |
|---|---|
| IPv4 subnet size /28 to /16 | [@subnet-sizing] |
| 5 reserved per subnet: network, +1 router, +2 DNS, +3 future, broadcast | [@subnet-sizing] |
| NAT: 55,000 simultaneous connections per unique destination per address | [@natgw-basics] |
| Zonal NAT: up to 8 IPv4 addresses (1 primary + 7 secondary); default 2 Elastic IPs on a public gateway | [@natgw-basics] |
| Regional NAT: up to 32 addresses per AZ; no private NAT; expansion to a new AZ up to 60 min | [@natgw-regional] |
| NAT bandwidth 5 Gbps, scales to 100 Gbps | [@natgw-basics] |
| No security group can attach to a NAT gateway | [@natgw-basics] |
| Flow logs omit Amazon DNS, metadata (169.254.169.254), DHCP, ARP | [@flow-limits] |

## Common misconceptions

- "A public IP makes it public." Without the IGW route it does not. [@igw]
- "NAT gateways are always zonal" (or "always regional"). Standard gateways are created in one AZ [@natgw-basics]; regional gateways, announced Nov 2025, span AZs without a public subnet, and private NAT is zonal only [@natgw-regional] [@whatsnew-regional-nat].
- "Flow logs show everything." Several traffic classes are excluded. [@flow-limits]

## Practical implications

- Zonal gateways: one NAT gateway and route table per AZ; route each private subnet to its own AZ's NAT.
- Plan non-overlapping CIDRs before connecting networks (derivation: identical prefixes cannot be disambiguated).
- Debug order: Reachability Analyzer, route tables both directions, flow logs REJECTs, then filters.

## Terminology

- **IGW**: attachable gateway giving a VPC internet routing and public-IP NAT.
- **Elastic IP**: static public IPv4 address you allocate.
- **Local route**: automatic route for the VPC CIDR.
- **Main route table**: the route table created with the VPC.
