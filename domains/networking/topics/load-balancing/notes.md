---
domain: networking
topic: load-balancing
type: notes
title: Load balancing
updated: 2026-12-02
references:
  - id: envoy-lb
    title: "Envoy: Supported load balancers"
    url: https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/load_balancing/load_balancers
    org: Envoy project
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "selects N random available hosts as specified in the configuration (2 by default)"
        supports: "Envoy P2C samples N hosts, 2 by default"
      - quote: "approximately double the keys will move"
        supports: "Maglev moves roughly twice as many keys as ring hash on host removal"
  - id: grpc-lb
    title: "gRPC Load Balancing"
    url: https://grpc.io/blog/grpc-load-balancing/
    org: gRPC
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "With HTTP/2, LB can distribute the streams from one client among multiple backends"
        supports: "L7 balancer can spread streams of one HTTP/2 client across backends"
  - id: alb-tg
    title: "Edit target group attributes for your Application Load Balancer"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-target-group-attributes.html
    org: AWS
    accessed: 2026-12-02
    section: "Deregistration delay; Routing algorithm; Slow start mode; Sticky sessions"
    kind: official-docs
    anchors:
      - quote: "waits 300 seconds before completing the deregistration process"
        supports: "ALB deregistration delay defaults to 300 s"
      - quote: "the client receives a 500-level error response"
        supports: "Target closing the connection before the delay elapses gives the client a 5xx"
  - id: alb-health
    title: "Health checks for Application Load Balancer target groups"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/target-group-health-checks.html
    org: AWS
    accessed: 2026-12-02
    section: "Health check settings"
    kind: official-docs
    anchors:
      - quote: "The range is 5–300 seconds. The default is 30 seconds"
        supports: "Health check interval default 30 s"
      - quote: "considering an unhealthy target healthy. The range is 2–10. The default is 5"
        supports: "Healthy threshold default 5"
---

## Core ideas

- A balancer decides **per connection (L4)** or **per request (L7)**; the unit of decision is the unit of balance. See [L4 vs L7](glossary:l4-l7).
- Long-lived, multiplexed connections (HTTP/2, gRPC) make connection-level balancing lopsided: many RPCs ride one pinned connection [@grpc-lb].
- Algorithm choice matters less than feedback: load-aware choices (least requests, P2C) beat blind rotation when request cost varies [@alb-tg][@envoy-lb].
- Health checks and draining decide whether a deploy or a bad node is invisible or an outage.
- Stickiness trades even load for state locality and is a failure-mode source.

## Key mechanisms

| Mechanism | Behaviour |
|---|---|
| Round robin | Sequential rotation; fine when requests and targets are uniform [@alb-tg] |
| Least outstanding / least request | Prefer the target with fewest in-flight requests [@alb-tg] |
| Power of two choices | Sample N=2 hosts at random, take the one with fewer active requests; avoids herding [@envoy-lb] |
| Ring hash / Maglev | Consistent hashing; one host change moves about 1/N of keys with ring hash; Maglev builds faster but moves more keys on removal [@envoy-lb] |
| Cookie stickiness | Balancer-issued cookie maps a client to a target; first pick still uses the algorithm [@alb-tg] |

## Facts worth remembering

- ALB defaults (AWS, not universal): round robin; deregistration delay 300 s [@alb-tg].
- ALB health check defaults: interval 30 s, timeout 5 s, healthy threshold 5, unhealthy threshold 2, success code 200 [@alb-health].
- If every target is unhealthy, ALB fails open and sends to all targets [@alb-health].
- Slow start ramps a new target's share linearly; ALB cannot combine it with least outstanding requests [@alb-tg].
- Envoy P2C: N defaults to 2 for equal weights [@envoy-lb].

## Common misconceptions

- "Round robin means even load." It means even request counts; cost per request is what varies.
- "L4 is enough for gRPC." Per-connection decisions pin streams to one backend [@grpc-lb].
- "Unhealthy targets receive nothing." With fail-open they get everything [@alb-health].
- "Stickiness is free." A failed sticky target moves the session permanently to the new target in ALB's app-cookie mode [@alb-tg].

## Practical implications

- Use L7 (or client-side balancing) for HTTP/2 and gRPC [@grpc-lb].
- Make the health endpoint cheap and shallow; a check that exercises a shared dependency fails every target at once, and fail-open then hides it.
- Set drain time at least as long as your longest request; keep application keep-alive longer than the balancer's idle timeout (see [cloud load balancers](topic:cloud-load-balancers)).
- Use slow start or warm-up for JIT/cold-cache services.

## Terminology

- [L4/L7](glossary:l4-l7): decision on TCP/UDP flows vs on HTTP messages.
- Target/upstream/backend: a node the balancer sends traffic to.
- Draining: no new work, in-flight work finishes [@alb-tg].
- Fail open: route to all targets when none are healthy [@alb-health].
