---
domain: networking
topic: anycast-global-traffic
type: notes
title: Anycast and global traffic management
updated: 2026-12-02
references:
  - id: rfc4786
    title: "RFC 4786: Operation of Anycast Services"
    url: https://www.rfc-editor.org/rfc/rfc4786
    org: IETF
    author: J. Abley, K. Lindqvist
    published: 2006-12
    accessed: 2026-12-02
    section: "3.1 General Description; 4.4.1 Signalling Service Availability; 4.4.3 Equal-Cost Paths; 4.4.4 Route Dampening; 4.8.3 Intra-Node Interior Connectivity"
    kind: spec
    anchors:
      - quote: "it is essential for the node to be ready to accept requests before they start to arrive"
        supports: "A node must be ready for requests before they arrive; coupling route to service availability is desirable"
      - quote: "availability of the service triggers the route advertisement, and non-availability of the service triggers a route withdrawal"
        supports: "Non-availability of the service might trigger route withdrawal"
      - quote: "nodes should be configured such that rapid oscillations are avoided"
        supports: "Avoid rapid advertise/withdraw oscillation, e.g. with a minimum delay before re-advertising"
  - id: r53-routing
    title: "Amazon Route 53 Developer Guide: Choosing a routing policy"
    url: https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/routing-policy.html
    org: AWS
    accessed: 2026-12-02
    section: "Choosing a routing policy"
    kind: official-docs
    anchors:
      - quote: "up to eight healthy records selected at random"
        supports: "Route 53 multivalue answer returns up to eight healthy records, chosen at random"
  - id: aws-ga-how
    title: "AWS Global Accelerator Developer Guide: How AWS Global Accelerator works"
    url: https://docs.aws.amazon.com/global-accelerator/latest/dg/introduction-how-it-works.html
    org: AWS
    accessed: 2026-12-02
    section: "Overview; Understanding idle timeout in AWS Global Accelerator; Using static IP addresses in AWS Global Accelerator; How Global Accelerator uses health checks; How you can manage traffic flow with traffic dials and endpoint weights; ICMP response messages"
    kind: official-docs
    anchors:
      - quote: "The timeout is 340 seconds for TCP connections. The timeout is 30 seconds for UDP connections"
        supports: "GA idle timeout 340 s TCP, 30 s UDP"
      - quote: "You cannot use TCP keep-alive packets to maintain an open connection"
        supports: "TCP keep-alives do not count toward idle timeout"
      - quote: "For IPv4, Global Accelerator provides two static IPv4 addresses. For dual-stack, Global Accelerator provides a total of four addresses"
        supports: "Two static IPv4 addresses, four with dual-stack"
      - quote: "If Global Accelerator doesn’t have any healthy endpoints to route traffic to in a standard accelerator, it routes requests to all endpoints"
        supports: "With no healthy endpoint, traffic goes to all endpoints"
      - quote: "By default, the weight for an endpoint is 128—that is, half of the maximum value for a weight, 255"
        supports: "Endpoint weight default 128, max 255"
      - quote: "Note that for PMTUD to work, the security groups of your endpoints must also allow ICMP traffic."
        supports: "Behind Global Accelerator, endpoint security groups must allow ICMP or path MTU discovery fails for some client networks"
---

## Core ideas

- Anycast: one service address announced from several sites; the routing system, not the service, picks which site each request reaches [@rfc4786].
- Failover works by route withdrawal: non-availability of the service might trigger withdrawal of the route, and tying the two together is desirable [@rfc4786].
- DNS steering instead gives different clients different addresses, chosen by policy and health [@r53-routing]. The two can be combined.
- Anycast chooses by routing topology (nearest in routing terms, not necessarily lowest latency; this is an inference from topology-based selection). DNS policies can choose by latency, geography or weight [@r53-routing].
- Long-lived and multi-packet flows are the hard case for anycast [@rfc4786].

## Key mechanisms

- **Selection.** The routing system decides per request using topology and where the request starts [@rfc4786]. Operators influence it; load balancing between sites is typically difficult [@rfc4786].
- **Withdrawal.** Tie the route to service health: non-availability of the service might trigger withdrawal [@rfc4786]. Rapid oscillation can cause operational problems, so nodes should avoid it, for example with a minimum delay after a withdrawal before re-advertising [@rfc4786].
- **Covering prefix.** A host route cannot in general be relied on to propagate globally, so a covering route is necessary [@rfc4786]; keeping it announced while local service is down might black-hole requests [@rfc4786].
- **Flow affinity.** Per-flow hash-based ECMP keeps one transaction on one node; per-packet balancing across neighbours can break the service for downstream clients [@rfc4786].
- **DNS policies** on Route 53: simple, failover, geolocation, geoproximity, latency, IP-based, multivalue, weighted, AZ-affinity [@r53-routing].
- **Managed anycast.** AWS Global Accelerator gives static IPs that are anycast from the AWS edge; traffic enters the AWS network at the closest edge and goes to a regional endpoint chosen by location, health and weights [@aws-ga-how].

## Facts worth remembering

| Fact | Value |
|---|---|
| Global Accelerator addresses | Two static IPv4; four with dual-stack [@aws-ga-how] |
| GA idle timeout | 340 s TCP, 30 s UDP; not customisable; TCP keep-alives do not count [@aws-ga-how] |
| GA failover scope | New connections move; established ones stay until idle timeout [@aws-ga-how] |
| GA standard accelerator with no healthy endpoint | Routes to all endpoints [@aws-ga-how] |
| GA traffic dial | Percentage of traffic already directed to an endpoint group [@aws-ga-how] |
| GA endpoint weight | Default 128, maximum 255 [@aws-ga-how] |
| Route 53 multivalue | Up to eight healthy records, random [@r53-routing] |

## Common misconceptions

- **"Anycast load-balances."** Load balancing between nodes is typically difficult [@rfc4786].
- **"Anycast fails over instantly."** Only after the route is withdrawn and the network reconverges (inference from route-withdrawal mechanism).
- **"Healthy edge means healthy service."** Announced route with a dead backend black-holes traffic [@rfc4786].
- **"Failover moves existing connections."** On Global Accelerator they stay until idle timeout [@aws-ga-how].

## Practical implications

- Bind route advertisement to a real service health check, with hold-down before re-advertising.
- Pick DNS steering when you need control (weights, geography); anycast when you need address stability and network-level failover.
- Design long-lived sessions to reconnect cleanly.
- Behind Global Accelerator, endpoint security groups must allow ICMP or path MTU discovery fails for some client networks [@aws-ga-how].

## Terminology

| Term | Meaning |
|---|---|
| Anycast | One address announced from several nodes; routing picks one [@rfc4786] |
| Route withdrawal | Stopping the advertisement so traffic leaves a failed node |
| Traffic dial | Per-endpoint-group traffic percentage control |
| Geoproximity | DNS policy by resource location, with optional shifting |
