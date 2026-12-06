---
domain: networking
topic: cloud-connectivity
type: guide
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
    anchors:
      - quote: "you can't create a VPC peering connection if any of the CIDR blocks overlap"
        supports: "one overlapping block among several blocks blocks peering"
      - quote: "VPC peering does not support transitive peering relationships"
        supports: "peering is non-transitive"
  - id: aws-tgw
    title: "Amazon VPC Transit Gateways: What is AWS Transit Gateway"
    url: https://docs.aws.amazon.com/vpc/latest/tgw/what-is-transit-gateway.html
    org: AWS
    accessed: 2026-12-02
    section: "Transit gateway concepts; Pricing"
    kind: official-docs
    anchors:
      - quote: "Each attachment is associated with exactly one route table"
        supports: "each TGW attachment associates with exactly one route table"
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
    anchors:
      - quote: "gateway endpoints do not allow access from on-premises networks, from peered VPCs in other AWS Regions, or through a transit gateway"
        supports: "S3 gateway endpoint cannot be used from on-premises, cross-Region peers or via a TGW"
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
    anchors:
      - quote: "Direct Connect backup : Provide backup or overlay connectivity for high-capacity Direct Connect circuits"
        supports: "VPN as backup for Direct Connect is a use the AWS docs name"
  - id: aws-vpn-quotas
    title: "AWS Site-to-Site VPN quotas"
    url: https://docs.aws.amazon.com/vpn/latest/s2svpn/vpn-limits.html
    org: AWS
    accessed: 2026-12-02
    section: "Bandwidth and throughput; Maximum transmission unit (MTU)"
    kind: official-docs
    anchors:
      - quote: "Maximum packets per second (PPS) per standard VPN tunnel Up to 140,000"
        supports: "per-tunnel limit 140,000 packets/s for standard tunnels"
      - quote: "ECMP is not supported on VPN connections that use static routing"
        supports: "ECMP across VPN tunnels needs dynamic routing (on a transit gateway)"
      - quote: "A Site-to-Site VPN connection does not support Path MTU Discovery"
        supports: "no PMTUD over VPN, so lower MSS"
---

## Why it matters

Once you have more than one VPC, account or office, connectivity is a routing design problem. Choices made early (address plans, hub or mesh) are expensive to undo, and failures look like silent timeouts: a missing route, an overlapping range, an MTU mismatch. This guide uses AWS documentation; other clouds have equivalents with different limits.

## The 80/20

- Connectivity = route on each side + permitting security rules. If either is missing, traffic does not flow [@aws-peering].
- Peering is pairwise and non-transitive. AWS says a transit gateway attachment can be used instead of peering in some cases [@aws-peering]; past a handful of VPCs, or when a shared VPN or Direct Connect is needed, prefer a transit gateway (inference) [@aws-tgw].
- Overlapping CIDRs cannot be peered, and a single overlapping block among several blocks is enough to block it [@aws-peering]. Allocate non-overlapping ranges up front ([IP addressing](topic:ip-addressing)).
- Endpoints connect to a service, not a network. They avoid internet paths and keep address overlap from mattering to the consumer [@aws-privatelink] (overlap point is inference from the model, not a documented claim).
- On-premises links are VPN (quick, internet, MTU-limited) or Direct Connect (dedicated, needs BGP) [@aws-vpn-quotas] [@aws-dx].

Defer: Cloud WAN, VPC Lattice, Direct Connect hosted connections and LAG, encryption control.

## How it works

### VPC peering

A request is accepted by the other VPC's owner; neither side gets traffic until each adds a route for the peer's CIDR to its route tables [@aws-peering]. In the same Region you can reference the peer's security group in rules [@aws-peering]. Limits that matter: no transitive routing, and no use of the peer's internet gateway, NAT device, VPN, Direct Connect or S3 gateway endpoint [@aws-peering]. Public DNS names of peer instances resolve to public IPs unless you enable DNS resolution for the peering [@aws-peering].

### Transit gateway

A hub. VPCs, VPNs, Direct Connect gateways, other transit gateways and more attach to it. Each attachment is associated with exactly one TGW route table, which picks the next hop by destination [@aws-tgw]. Propagation differs by attachment: VPCs need static routes in their own route tables pointing at the gateway; VPN and Direct Connect gateway attachments can propagate routes dynamically to the TGW route table (BGP is used toward the on-premises router); peering attachments need static routes [@aws-tgw]. Separate route tables let you segment (for example prod from dev) while sharing one VPN (inference). You pay per attachment-hour and per traffic processed [@aws-tgw].

### Private endpoints

Interface endpoints (PrivateLink) let private subnets reach AWS services, partner services or your own endpoint service without an internet gateway, NAT, public IP, VPN or Direct Connect [@aws-privatelink]. The consumer sees an address in its own VPC, so the provider's address plan is irrelevant (inference). S3 also offers a free gateway endpoint implemented as a route-table target, but it cannot be used from on-premises, peered VPCs in other Regions, or through a transit gateway; those need an interface endpoint, which costs extra [@aws-s3-gateway-endpoint]. Configuring private DNS only for the inbound Resolver endpoint lets on-premises use the interface endpoint while the VPC uses the free gateway endpoint [@aws-s3-gateway-endpoint].

### Hybrid links

Site-to-Site VPN: two tunnels per connection, each to a different public IP; configure both. On-premises to AWS traffic can use both, AWS to on-premises prefers one [@aws-vpn-tunnels]. Per tunnel: up to 1.25 Gbps and 140,000 packets/s (5 Gbps for large-bandwidth tunnels on a transit gateway). For VPN connections on a transit gateway, ECMP across tunnels needs dynamic routing; it is not supported with static routing [@aws-vpn-quotas]. See [VPNs and tunnelling](topic:vpn-tunneling).

Direct Connect: you need colocation or a partner, single-mode fibre, 802.1Q VLANs, and a router that speaks BGP [@aws-dx]. Private VIF reaches a VPC, public VIF reaches public AWS services, transit VIF reaches transit gateways via a Direct Connect gateway [@aws-dx]. Route exchange is [BGP](topic:bgp).

## Practical examples

Design check (practice, derived): three accounts, each a /16.

```
prod   10.10.0.0/16 --\
stage  10.20.0.0/16 ---+-- transit gateway -- VPN -- office 10.99.0.0/16
shared 10.30.0.0/16 --/
```

Each VPC route table: `10.0.0.0/8 -> tgw-attachment` (static). The TGW route tables learn VPC CIDRs by association/propagation and learn `10.99.0.0/16` from the VPN. Adding a fourth VPC with `10.10.0.0/16` collides with prod: fix the plan, not the cloud.

Per-component check using the AWS CLI (shape only):

```
aws ec2 describe-route-tables --filters Name=vpc-id,Values=vpc-EXAMPLE
aws ec2 search-transit-gateway-routes --transit-gateway-route-table-id tgw-rtb-EXAMPLE --filters Name=state,Values=active
```

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Peered VPCs cannot talk | Route missing on one side, or security group | Route tables on both VPCs; security groups [@aws-peering] |
| A to C via B fails | Transitive peering unsupported | Topology [@aws-peering] |
| Peering refused | Overlapping CIDR | Compare all associated blocks [@aws-peering] |
| On-prem cannot reach S3 endpoint | Gateway endpoint not reachable from outside the VPC | Use interface endpoint [@aws-s3-gateway-endpoint] |
| Large transfers hang over VPN, small work | MTU 1446, no PMTUD | Lower MSS [@aws-vpn-quotas] |
| Peer instance resolves to public IP | DNS resolution not enabled on peering | [@aws-peering] |

## Trade-offs

- Peering: simple, and no hub charge is stated on the cited page (inference), but full-mesh route and peering counts grow quadratically (arithmetic) and quotas apply [@aws-peering]. Transit gateway: central routing and sharing of VPN/DX, at attachment and data-processing charges [@aws-tgw].
- Endpoints: strong scoping of what is reachable, extra per-endpoint cost for interface endpoints [@aws-s3-gateway-endpoint].
- VPN: fast to set up, bounded by tunnel limits and MTU. Direct Connect: dedicated path, longer lead time (inference: it needs colocation or a partner) [@aws-dx] [@aws-vpn-quotas]. Using VPN as backup for Direct Connect is a use the AWS docs name [@aws-vpn-tunnels].

## Troubleshooting

1. Source security group and NACL allow the traffic? 
2. Source subnet route table: is there a route for the destination CIDR pointing at the right target?
3. Return path: does the destination side have a route back? Asymmetric routes are a common cause.
4. Transit gateway: check the attachment's associated route table has the destination.
5. DNS: does the name resolve to the private address you expect?
6. Small packets work, big hang: suspect MTU on VPN paths.

## Related topics

- [BGP](topic:bgp): how VPN and Direct Connect exchange routes.
- [VPNs and tunnelling](topic:vpn-tunneling): encapsulation and MTU.
- [DNS operations](topic:dns-operations): split-horizon resolution across connected networks.
- [IP addressing](topic:ip-addressing): non-overlapping plans.
- Defer: multi-cloud and SD-WAN designs.
