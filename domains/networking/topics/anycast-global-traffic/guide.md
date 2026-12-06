---
domain: networking
topic: anycast-global-traffic
type: guide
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
        supports: "A node must be ready for requests before they arrive"
      - quote: "a coupling between the routing information and the availability of the service at a particular node is desirable"
        supports: "coupling route to service availability is desirable"
      - quote: "non-availability of the service triggers a route withdrawal"
        supports: "this coupling might be such that service non-availability triggers a route withdrawal"
      - quote: "nodes should be configured such that rapid oscillations are avoided"
        supports: "Avoid rapid advertise/withdraw oscillation, e.g. with a minimum delay before re-advertising"
      - quote: "it is necessary to propagate a route that covers the Service Address"
        supports: "A covering route must propagate because host routes cannot be relied on globally"
      - quote: "continued advertisement of the covering prefix might cause requests to become black-holed"
        supports: "Covering prefix kept announced while local services are down can black-hole requests"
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
      - quote: "If Global Accelerator doesn’t have any healthy endpoints to route traffic to in a standard accelerator, it routes requests to all endpoints"
        supports: "With no healthy endpoint, traffic goes to all endpoints"
      - quote: "the security groups of your endpoints must also allow ICMP traffic"
        supports: "Endpoint security groups must allow ICMP for PMTUD"
      - quote: "By default, the weight for an endpoint is 128—that is, half of the maximum value for a weight, 255."
        supports: "weights (default 128, max 255) split traffic within a group"
      - quote: "increase (dial up) or decrease (dial down) the percentage of traffic to a specific endpoint group"
        supports: "Traffic dials cap a group's share of traffic"
---

## Why it matters

Serving one name from several regions raises two questions: how does a client get to a good site, and how does traffic leave a broken one. Two families answer them: anycast, where the network picks the site, and DNS steering, where the resolver answer picks it. Outages here look like "some users cannot connect", "failover took minutes", or "long uploads reset when a site changed".

## The 80/20

- Anycast announces one address from many sites; the routing system chooses which site a request reaches [@rfc4786].
- A site fails over by withdrawing its route. Coupling route advertisement to service availability is desirable; if routing stays up while the service is down, requests can be black-holed [@rfc4786].
- DNS steering hands out different addresses by policy (latency, geography, weight, health) [@r53-routing]. It gives control; anycast gives address stability.
- Anycast needs the routing system's node choice to stay stable for substantially longer than a transaction; multi-packet flows need a consistent path choice per flow [@rfc4786].
- Managed products (Global Accelerator) combine both: anycast entry, health-driven regional endpoint [@aws-ga-how]. Existing connections do not move [@aws-ga-how].

Defer: BGP communities, per-provider traffic engineering, CDN internals ([CDN](topic:cdn)).

## How it works

### Anycast selection

The same Service Address is announced from several nodes; the routing system decides which node is used for each request, based on topology and where the request starts [@rfc4786]. Operators can influence the choice, with limits that depend on the routing system's scale, and balancing load across nodes is typically hard [@rfc4786]. "Nearest" therefore means nearest by routing, which may differ from lowest latency (inference).

```
 client A --\                  /-- site EU  announces 192.0.2.0/24
             >-- BGP routing --+-- site US  announces 192.0.2.0/24
 client B --/                  \-- site APAC announces 192.0.2.0/24
```

### Failover by withdrawal

It is essential for a node to be ready to accept requests before they arrive, so coupling the route to service availability is desirable: non-availability of the service might trigger a route withdrawal [@rfc4786]. Rapid advertise/withdraw oscillation can cause operational problems, so nodes should be configured to avoid it, for example with a minimum delay after a withdrawal before re-advertising [@rfc4786]. In the global BGP system a host route cannot in general be relied on to propagate, so a covering route is necessary; if the covering prefix stays announced while local services are down, requests might be black-holed [@rfc4786]. Route basics: [BGP](topic:bgp).

### Flows and affinity

TCP services necessarily involve multi-packet transactions, and a single client-server interaction usually needs to stay with the same node. With equal-cost paths leading to different nodes, one transaction may be split; per-flow hash-based ECMP keeps one node per flow, while per-packet balancing across neighbouring ASes can make the service unavailable to clients downstream [@rfc4786]. A route change mid-flow can also move a flow to another node (inference from route-based selection); the RFC notes long-running flows have more complex failure modes than unreachability [@rfc4786].

### DNS-based steering

Route 53 policies: simple, failover (active-passive), geolocation, geoproximity, latency, IP-based, multivalue (up to eight healthy records), weighted, AZ-affinity [@r53-routing]. The client receives a concrete address, so steering is per DNS answer. Caching by resolvers and clients delays changes (general DNS behaviour; see [DNS operations](topic:dns-operations); stated as general behaviour, not from a cited source), whereas anycast reacts at routing speed (inference).

| | DNS steering | Anycast |
|---|---|---|
| Chooser | Authoritative answer policy [@r53-routing] | Routing system [@rfc4786] |
| Control | Weights, geography, latency | Limited, via routing |
| Failover | Health-checked answers, bounded by caching (inference) | Route withdrawal [@rfc4786] |
| Address | Differs per site | One for all |

### Managed anycast: Global Accelerator

Two static IPv4 addresses (four with dual-stack), anycast from the AWS edge, accept traffic at the edge closest to the user; standard accelerators then route to the best endpoint by location, health and weights [@aws-ga-how]. TCP is terminated at the edge and a new connection opened to the endpoint [@aws-ga-how]. Unhealthy endpoints lose new connections; established connections continue until idle timeout (340 s TCP, 30 s UDP) [@aws-ga-how]. With no healthy endpoint in a standard accelerator, traffic goes to all endpoints [@aws-ga-how]. Traffic dials cap a group's share; weights (default 128, max 255) split within a group [@aws-ga-how].

## Practical examples

### Designing multi-region ingress (derivation, not a sourced recipe)

1. One name, with health-checked regional load balancers ([load balancing](topic:load-balancing)).
2. Choose the steering layer: DNS policy for weights and geography, or an anycast front for stable IPs and fast entry.
3. Health signal must reflect the whole path to the dependency users need, not only the process.
4. Drain with a traffic dial or weight before maintenance, since existing connections stay [@aws-ga-how].
5. Test by failing a region deliberately; measure time until new connections succeed elsewhere.

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Users reach a site that errors | Route still announced, backend dead [@rfc4786] | Compare advertisement state with service health |
| Flapping between sites | Oscillating withdrawal/advertisement [@rfc4786] | Route-change history; add hold-down |
| Resets when path changes | Flow moved to another node (inference) | Server logs on both sites for same client |
| Some downstream clients cannot connect | Per-packet balancing upstream [@rfc4786] | Failures cluster behind one provider |
| Long connection dropped after drain | Existing connections kept until idle timeout [@aws-ga-how] | Connection age vs. timeout |
| Failures on some networks only | ICMP blocked, path MTU discovery broken [@aws-ga-how] | Check endpoint security groups for ICMP |

## Trade-offs

- DNS steering: fine control and no routing changes, but slower reaction and per-site addresses (inference).
- Anycast: one stable address and routing-speed failover, but weak control of load and difficulty with stateful flows [@rfc4786].
- Managed accelerator: less to operate, but fixed timeouts and vendor behaviour [@aws-ga-how].

## Troubleshooting

1. Which site served the user? Use server logs or a site identifier the service returns.
2. Is that site healthy and still advertising? Check advertisement against health.
3. Is the failure per connection (affinity, path MTU) or per site?
4. For DNS steering, check which answer the client's resolver holds.
5. For managed accelerators, check endpoint health and traffic dial settings [@aws-ga-how].

## Related topics

- [BGP](topic:bgp): how routes are announced and withdrawn.
- [DNS operations](topic:dns-operations): resolver behaviour behind DNS steering.
- [Load balancing](topic:load-balancing): the regional layer behind either approach.
- [CDN](topic:cdn) and [DDoS mitigation](topic:ddos-mitigation): common anycast users.
