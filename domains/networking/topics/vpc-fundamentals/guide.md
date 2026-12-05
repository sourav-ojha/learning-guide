---
domain: networking
topic: vpc-fundamentals
type: guide
title: VPC fundamentals
updated: 2026-12-03
references:
  - id: route-priority
    title: "Amazon VPC User Guide: How route priority works"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/route-tables-priority.html
    org: AWS
    accessed: 2026-12-02
    section: "How route priority works; Longest prefix match"
    kind: official-docs
    anchors:
      - quote: "most specific route that matches the traffic"
        supports: "Routing uses the most specific (longest prefix) matching route"
  - id: route-tables
    title: "Configure route tables (Amazon VPC User Guide)"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Route_Tables.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
  - id: igw
    title: "Enable internet access for a VPC using an internet gateway"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Internet_Gateway.html
    org: AWS
    accessed: 2026-12-02
    section: "Internet gateway basics; IP addresses and NAT"
    kind: official-docs
    anchors:
      - quote: "horizontally scaled, redundant, and highly available VPC component"
        supports: "The internet gateway is horizontally scaled and highly available"
  - id: natgw
    title: "NAT gateways (Amazon VPC User Guide)"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/vpc-nat-gateway.html
    anchors:
      - quote: "Connections must always be initiated from within the VPC containing the NAT gateway"
        supports: "NAT gateway is outbound-only; connections start inside the VPC"
      - quote: "the internet gateway then maps the private IPv4 address of the public NAT gateway to the Elastic IP address associated with the NAT gateway"
        supports: "source address rewritten twice: NAT private IP, then IGW maps to Elastic IP"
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
      - quote: "associating 2 Elastic IP addresses to your public NAT gateway by default"
        supports: "Public NAT gateway defaults to 2 Elastic IPs"
  - id: subnet-sizing
    title: "Amazon VPC User Guide: Subnet CIDR blocks"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html
    org: AWS
    accessed: 2026-12-02
    section: "Subnet sizing for IPv4"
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
  - id: flow-logs
    title: "Logging IP traffic using VPC Flow Logs"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/flow-logs.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "Flow log data is collected outside of the path of your network traffic"
        supports: "Flow logs are collected out of band without affecting throughput"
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

## Why it matters

A VPC is a software-defined L3 network: a CIDR range, subnets carved from it, and route tables that decide where each subnet's packets go. Nearly every "my service can't reach X" in AWS is one of four things: a missing route, a missing public address, a filter ([security groups and NACLs](topic:cloud-firewalls)), or an exhausted NAT. This guide covers the first two and how to tell them apart.

## The 80/20

- **"Public subnet" is a routing fact, not a setting.** A subnet whose route table has a route to an internet gateway is public; without one it is private. [@igw]
- **Routing picks the longest matching prefix.** The automatic `local` route covers the VPC CIDR; `0.0.0.0/0` is only the fallback. [@route-priority]
- **Internet reachability needs both a route and a public address.** The instance never sees its public IP; the internet gateway translates. [@igw]
- **Private instances reach out through a NAT gateway.** A standard (zonal) gateway lives in one AZ's public subnet: one per AZ, routed from that AZ's subnets. A regional gateway is the newer alternative. [@natgw] [@natgw-basics] [@natgw-regional]
- **CIDR plans are hard to change.** Size for growth, avoid overlap with anything you will ever connect.
- **Debug with Reachability Analyzer first, flow logs second.**

Defer: transit gateway and peering ([cloud connectivity](topic:cloud-connectivity)), VPC endpoints, IPv6 egress-only gateways, route propagation.

## How it works

### Subnets and CIDRs

Subnets are slices of the VPC CIDR and cannot overlap. IPv4 subnets range from /28 to /16. In each subnet AWS reserves five addresses: network, VPC router (+1), DNS (+2), future use (+3) and broadcast (last). [@subnet-sizing] So a /28 gives 16 - 5 = 11 usable addresses (derivation).

A subnet lives in one Availability Zone; the AZ boundary is your failure domain. See [IP addressing](topic:ip-addressing) for CIDR arithmetic.

### Route tables

Each route is a destination (CIDR or prefix list) plus a target such as an internet gateway, NAT gateway, peering connection or VPN. [@route-tables] Selection is longest prefix first; on equal prefixes static routes beat propagated ones. [@route-priority]

```
Destination      Target
10.0.0.0/16      local            # VPC CIDR, automatic
172.31.0.0/16    pcx-...          # more specific than default
0.0.0.0/0        igw-...          # everything else
```

This is the AWS documentation's own example shape. [@route-priority] There is no ARP, broadcast or gateway IP to configure; the +1 router address exists only as the abstraction. For the general algorithm see [IP routing](topic:ip-routing).

### Internet gateway

The IGW is horizontally scaled and highly available; you attach it and add a route. [@igw] For IPv4 it does one-to-one NAT: outbound packets get the instance's public or Elastic IP as source, inbound packets to that address are rewritten to the private IP. [@igw] Consequences:

| Public subnet route | Public IPv4 | Result |
|---|---|---|
| yes | yes | Internet reachable (if filters allow) |
| yes | no | Can't talk to internet over IPv4 |
| no | yes | Not reachable; the docs state the address does not help without the route [@igw] |

IPv6 addresses are globally unique and public by default, so for IPv6 only the route and filters decide. [@igw]

### NAT gateway

A public NAT gateway sits in a public subnet with an Elastic IP; private subnets route `0.0.0.0/0` to it. It allows outbound connections only: connections must start inside the VPC. [@natgw] Source address is rewritten twice: instance to NAT's private IP, then the IGW maps that to the Elastic IP. [@natgw]

Limits that bite (zonal gateway): 55,000 simultaneous connections per unique destination (IP, port, protocol) per attached IPv4 address, raisable by adding addresses up to 8 (a public gateway is limited to 2 Elastic IPs by default); the gateway is in one AZ, so a shared NAT takes other AZs offline if its own AZ fails; security groups cannot be attached to it. [@natgw-basics]

Regional NAT gateways (announced November 2025 [@whatsnew-regional-nat]) differ: you create one for the VPC in regional availability mode, it expands and contracts across AZs as workloads appear, needs no public subnet, and one route target serves every AZ. Automatic mode lets AWS manage addresses and AZ expansion; manual mode leaves both to you. Expansion to a new AZ can take up to 60 minutes, during which traffic is processed in another zone. Regional gateways do not support private NAT, and AWS advises zonal gateways for that. They allow up to 32 addresses per AZ against 8 for zonal. [@natgw-regional] Existing designs, including the layout below, use zonal gateways.

## Practical examples

Per-AZ egress layout with zonal gateways (derivation from the rules above):

```
AZ-a  public  10.0.0.0/24  0.0.0.0/0 -> igw      holds nat-a
AZ-a  private 10.0.8.0/22  0.0.0.0/0 -> nat-a
AZ-b  public  10.0.1.0/24  0.0.0.0/0 -> igw      holds nat-b
AZ-b  private 10.0.12.0/22 0.0.0.0/0 -> nat-b
```

CIDR planning (practice, not from a source): reserve a /16 per VPC from a central registry, split by AZ and tier, keep spare space unallocated, and never reuse a range that appears on-premises or in another account you might peer.

Reachability check (illustrative command shape; see the Reachability Analyzer guide for exact options):

```
aws ec2 create-network-insights-path --source <eni> --destination <eni> \
  --protocol tcp --destination-port 443
aws ec2 start-network-insights-analysis --network-insights-path-id <path>
```

Reachability Analyzer produces hop-by-hop details when reachable and names the blocking component (security group, NACL, route table, load balancer) when not. [@reachability]

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Private instance can't reach internet | no `0.0.0.0/0` route to NAT, or NAT's subnet lacks IGW route | inspect both route tables |
| Public-subnet instance has no outbound internet | no public IPv4 | check instance address; the IGW only translates for public addresses [@igw] |
| All AZs lose egress at once | one NAT shared across AZs, its AZ down | NAT count vs AZs [@natgw-basics] |
| Intermittent connect failures through NAT to one destination | port allocation exhaustion toward a single IP:port | connection count to that destination; more NAT addresses [@natgw-basics] |
| Peering/VPN fails | overlapping CIDRs (derivation: the router cannot choose between identical prefixes) | compare CIDRs |
| Subnet "ran out" of IPs | five reserved plus ENIs from services | free addresses count |

## Trade-offs

- **Zonal NAT per AZ vs shared:** per-AZ costs more and survives AZ loss; shared is cheaper but a single AZ failure removes egress for all. [@natgw-basics]
- **Large vs small subnets:** a /28 wastes five addresses (31%); oversized subnets waste your CIDR budget. [@subnet-sizing]
- **Public instances vs NAT:** public addresses avoid NAT limits but expose hosts to the filters you must get right.
- **Narrow default routes:** the IGW route can be scoped to specific ranges instead of `0.0.0.0/0`. [@igw]

## Troubleshooting

1. Name source ENI, destination, protocol, port. Run Reachability Analyzer; it is static configuration analysis. [@reachability]
2. If it says reachable but traffic fails, suspect things it does not model: the app, OS firewall, or conntrack limits.
3. Walk the route tables on both sides; the return path must work too.
4. Enable flow logs and look for REJECT records. They are collected out of band without affecting throughput. [@flow-logs] They do not record Amazon DNS, instance metadata, DHCP, ARP or the default router address traffic. [@flow-limits]
5. Check [security groups and NACLs](topic:cloud-firewalls) last.

## Related topics

- [IP routing](topic:ip-routing), [NAT](topic:nat): the mechanisms underneath.
- [Security groups and NACLs](topic:cloud-firewalls): filtering on this path.
- [Cloud connectivity](topic:cloud-connectivity), [Cloud load balancers](topic:cloud-load-balancers): defer until the above is solid.
