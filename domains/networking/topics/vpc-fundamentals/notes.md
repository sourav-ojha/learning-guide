---
domain: networking
topic: vpc-fundamentals
type: notes
title: VPC fundamentals
updated: 2026-12-02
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
  - id: natgw
    title: "NAT gateways (Amazon VPC User Guide)"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/vpc-nat-gateway.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
  - id: natgw-basics
    title: "NAT gateway basics (Amazon VPC User Guide)"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-basics.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
  - id: subnet-sizing
    title: "Amazon VPC User Guide: Subnet CIDR blocks"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
  - id: flow-limits
    title: "Flow log limitations (Amazon VPC User Guide)"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/flow-logs-limitations.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
  - id: reachability
    title: "What is Reachability Analyzer?"
    url: https://docs.aws.amazon.com/vpc/latest/reachability/what-is-reachability-analyzer.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
---

## Core ideas

- Public vs private subnet is defined by whether its route table has a route to an internet gateway. [@igw]
- Routing is longest-prefix match; `local` covers the VPC CIDR. [@route-priority]
- Internet reachability over IPv4 needs route plus public/Elastic IP. [@igw]
- Private egress goes through a zonal NAT gateway in a public subnet. [@natgw] [@natgw-basics]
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
| NAT: up to 8 IPv4 addresses (1 primary + 7 secondary) | [@natgw-basics] |
| NAT bandwidth 5 Gbps, scales to 100 Gbps | [@natgw-basics] |
| No security group can attach to a NAT gateway | [@natgw-basics] |
| Flow logs omit Amazon DNS, metadata (169.254.169.254), DHCP, ARP | [@flow-limits] |

## Common misconceptions

- "A public IP makes it public." Without the IGW route it does not. [@igw]
- "NAT gateways are regional." They are created in one AZ. [@natgw-basics]
- "Flow logs show everything." Several traffic classes are excluded. [@flow-limits]

## Practical implications

- One NAT gateway and route table per AZ; route each private subnet to its own AZ's NAT.
- Plan non-overlapping CIDRs before connecting networks (derivation: identical prefixes cannot be disambiguated).
- Debug order: Reachability Analyzer, route tables both directions, flow logs REJECTs, then filters.

## Terminology

- **IGW**: attachable gateway giving a VPC internet routing and public-IP NAT.
- **Elastic IP**: static public IPv4 address you allocate.
- **Local route**: automatic route for the VPC CIDR.
- **Main route table**: the route table created with the VPC.
