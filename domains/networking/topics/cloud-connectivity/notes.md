---
domain: networking
topic: cloud-connectivity
type: notes
title: Connecting cloud networks
updated: 2026-12-02
references:
  - id: aws-peering
    title: "Amazon VPC Peering Guide: How VPC peering connections work"
    url: https://docs.aws.amazon.com/vpc/latest/peering/vpc-peering-basics.html
    org: AWS
    accessed: 2026-12-02
    section: "VPC peering limitations"
    kind: official-docs
  - id: aws-tgw
    title: "Amazon VPC Transit Gateways: What is AWS Transit Gateway"
    url: https://docs.aws.amazon.com/vpc/latest/tgw/what-is-transit-gateway.html
    org: AWS
    accessed: 2026-12-02
    section: "Transit gateway concepts; Pricing"
    kind: official-docs
  - id: aws-privatelink
    title: "AWS PrivateLink: What is AWS PrivateLink"
    url: https://docs.aws.amazon.com/vpc/latest/privatelink/what-is-privatelink.html
    org: AWS
    accessed: 2026-12-02
    section: "What is AWS PrivateLink"
    kind: official-docs
  - id: aws-s3-gateway-endpoint
    title: "AWS PrivateLink: Gateway endpoints for Amazon S3"
    url: https://docs.aws.amazon.com/vpc/latest/privatelink/vpc-endpoints-s3.html
    org: AWS
    accessed: 2026-12-02
    section: "Considerations; Private DNS"
    kind: official-docs
  - id: aws-dx
    title: "AWS Direct Connect User Guide: What is Direct Connect"
    url: https://docs.aws.amazon.com/directconnect/latest/UserGuide/Welcome.html
    org: AWS
    accessed: 2026-12-02
    section: "Network requirements; Supported virtual interface types"
    kind: official-docs
  - id: aws-vpn-tunnels
    title: "AWS Site-to-Site VPN: Tunnel options"
    url: https://docs.aws.amazon.com/vpn/latest/s2svpn/VPNTunnels.html
    org: AWS
    accessed: 2026-12-02
    section: "Tunnel options for your connection"
    kind: official-docs
  - id: aws-vpn-quotas
    title: "AWS Site-to-Site VPN quotas"
    url: https://docs.aws.amazon.com/vpn/latest/s2svpn/vpn-limits.html
    org: AWS
    accessed: 2026-12-02
    section: "Bandwidth and throughput; Maximum transmission unit (MTU)"
    kind: official-docs
---

## Core ideas

- Every option is a routing decision: which route table entry points at which attachment. Connectivity needs routes on both sides plus allowing security rules [@aws-peering].
- Peering is pairwise and non-transitive; a transit gateway is a hub with its own route tables; endpoints expose one service rather than a network [@aws-peering] [@aws-tgw] [@aws-privatelink].
- Overlapping address space blocks peering outright [@aws-peering]. Plan [addressing](topic:ip-addressing) before connecting.
- Hybrid links come in two kinds: encrypted tunnels over the internet (VPN) and a dedicated circuit (Direct Connect) [@aws-vpn-tunnels] [@aws-dx].

## Key mechanisms

| Option | Model | Notes |
|---|---|---|
| Peering | One-to-one, routes added by hand in each VPC | No transitive routing; cannot borrow the peer's NAT, internet gateway, VPN or Direct Connect [@aws-peering] |
| Transit gateway | Hub; attachments associate with exactly one TGW route table; routes propagate from VPN and Direct Connect gateway attachments | VPC attachments need static routes; billed per attachment-hour and per traffic processed [@aws-tgw] |
| Interface endpoint / PrivateLink | Private connection to an AWS or partner service, no internet gateway, NAT or public IP needed | Controls which services are reachable [@aws-privatelink] |
| Gateway endpoint (S3) | Route table target, no extra charge | Not usable from on-premises, other-region peers or through a transit gateway [@aws-s3-gateway-endpoint] |
| Site-to-Site VPN | Two tunnels per connection | Standard tunnel up to 1.25 Gbps [@aws-vpn-quotas] |
| Direct Connect | Fibre to a Direct Connect location; private, public and transit virtual interfaces | Device must speak BGP [@aws-dx] |

## Facts worth remembering

- Peering MTU: 9001 bytes in-region, 8500 inter-region [@aws-peering]. Transit gateway: 8500 between VPCs and Direct Connect, 1500 over VPN [@aws-tgw].
- VPN MTU 1446, MSS 1406; no Path MTU Discovery support [@aws-vpn-quotas].
- Peering requests expire after 7 days if not accepted [@aws-peering].
- Gateway endpoints: default quota 20 per Region [@aws-s3-gateway-endpoint].

## Common misconceptions

- "Peer A to B and A to C gives B to C." Not transitive [@aws-peering].
- "Peering A to a VPC with a VPN gives me the VPN." Edge-to-edge routing is not supported [@aws-peering].
- "The S3 gateway endpoint works from on-premises." It does not; use an interface endpoint [@aws-s3-gateway-endpoint].
- "Direct Connect is encrypted." The docs fetched describe a fibre link with VLAN encapsulation and say nothing of encryption; do not assume it.

## Practical implications

- Few VPCs: peering is simplest. Many VPCs or hybrid: a hub, accepting the per-attachment and per-GB cost [@aws-tgw].
- To reach one service across accounts, expose it as an endpoint service instead of routing networks together [@aws-privatelink].
- Gateway-endpoint switch-over resets open TCP connections [@aws-s3-gateway-endpoint].
- Over VPN, set MSS to avoid fragmentation since PMTUD is unsupported [@aws-vpn-quotas].

## Terminology

| Term | Meaning |
|---|---|
| Attachment | A VPC, VPN, Direct Connect gateway or peering linked to a transit gateway |
| Virtual interface | A BGP-carrying VLAN on a Direct Connect connection |
| Customer gateway | Your side of a VPN connection |
