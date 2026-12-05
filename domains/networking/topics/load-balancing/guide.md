---
domain: networking
topic: load-balancing
type: guide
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

## Why it matters

A load balancer spreads work, hides failed nodes and makes deploys possible. It also explains a family of production symptoms: one hot backend while others idle, errors during every deploy, a gRPC service that ignores new pods, and an outage that health checks reported as fine.

## The 80/20

- **Decide the unit.** L4 balances connections; L7 balances requests. Everything else follows from that choice.
- **Connections that live long defeat connection balancing.** HTTP/2 multiplexes many RPCs on one connection, so an L4 proxy pins them to one backend [@grpc-lb].
- **Prefer feedback-based algorithms** (least outstanding requests, P2C) when request cost varies; round robin is fine when it does not [@alb-tg][@envoy-lb].
- **Health checks and draining are the availability features.** Tune them as carefully as the algorithm.
- **Stickiness is a debt.** Use it only when state really lives on the node.

Defer: consistent-hash internals, Maglev table sizing, client-side balancing libraries, global traffic steering ([anycast and global traffic](topic:anycast-global-traffic)).

## How it works

### L4 versus L7

An L4 balancer copies bytes between a client connection and one backend connection without parsing them; it has little processing overhead [@grpc-lb]. An L7 balancer terminates the protocol and can pick a backend per request, including distributing streams of one HTTP/2 client across backends [@grpc-lb]. L7 costs more CPU and adds a parse step; it is what enables header/path routing, retries and per-request metrics. Proxy mechanics live in [proxies](topic:proxies).

```
client --conn--> [L4] --one conn--> backend A   (all streams stuck on A)
client --conn--> [L7] --req1--> A
                      --req2--> B               (per-request choice)
```

### Algorithms

- **Round robin**: sequential; ALB describes it as suited to similar request complexity and similar targets [@alb-tg].
- **Least outstanding requests**: lowest in-progress count; suited to varying request cost or target capacity [@alb-tg].
- **Power of two choices**: Envoy samples N hosts (2 by default) and takes the one with fewest active requests, in O(1); the docs say it resists herding, where many balancers pile onto the same host [@envoy-lb].
- **Random**: Envoy notes it generally beats round robin without health checking, because round robin biases toward the host after a failed one [@envoy-lb].
- **Consistent hashing** (ring hash, Maglev): the same key goes to the same host, for caches and sharded state. With ring hash, losing one of N hosts moves about 1/N of requests; Maglev builds and selects faster but moves roughly twice as many keys on removal [@envoy-lb].

### Health checks

The balancer probes each target every interval; consecutive failures beyond the unhealthy threshold remove it, consecutive successes restore it. ALB defaults: 30 s interval, 5 s timeout, unhealthy threshold 2, healthy threshold 5, success code 200 [@alb-health]. Derivation (not from the source): with defaults a dead target is detected after roughly 2 x 30 s = 60 s, and a recovered one returns after about 5 x 30 s = 150 s.

If all targets are unhealthy, ALB routes to all of them anyway (fail open) [@alb-health]. Other balancers differ; check yours.

### Draining and slow start

On deregistration ALB stops new requests and keeps the target in `draining` for the deregistration delay (default 300 s); if the target closes the connection earlier, the client gets a 5xx [@alb-tg]. Slow start raises a new target's share linearly over a configured period [@alb-tg].

### Session affinity

ALB duration-based stickiness issues an encrypted `AWSALB` cookie; the first request still uses the algorithm. If the cookie points at an unhealthy or deregistered target, a new target is chosen [@alb-tg]. With application cookies, the session stays on the replacement even after the failed target recovers [@alb-tg]. After a scale-out, stickiness leaves new targets underused until cookies expire [@alb-tg].

## Practical examples

**Worked example (derivation).** 4 backends, 1000 req/s, 5% of requests cost 20x the rest. Round robin gives each backend 250 req/s regardless of cost; a backend that happens to receive the expensive ones queues. Least outstanding requests shifts new requests away from the backend with a backlog.

Inspect target health on AWS (shape from the CLI docs, output not captured here):

```
aws elbv2 describe-target-health --target-group-arn <arn>
```

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| One backend hot, gRPC | L4 or connection-pinned streams [@grpc-lb] | Per-backend request rate vs connection count |
| 5xx on every deploy | Drain shorter than longest request, or target closes connections early [@alb-tg] | Errors align with deregistration events |
| Healthy dashboard, failing app | Fail open or shallow check [@alb-health] | Target health says unhealthy for all |
| New nodes idle after scale-out | Stickiness [@alb-tg] | Per-target load vs cookie duration |
| Cold node slow on first minute | No warm-up [@alb-tg] | Latency of newly registered targets |

## Trade-offs

| Choice | Gains | Costs |
|---|---|---|
| L4 | Simple, low overhead | Per-connection balance only |
| L7 | Per-request balance, routing, retries | CPU, parsing, another place to fail |
| Least outstanding | Adapts to slow nodes | Cannot combine with slow start on ALB [@alb-tg] |
| Consistent hash | Cache and state locality | Skew, and key movement on membership change [@envoy-lb] |
| Sticky sessions | Local state | Uneven load, session loss on failure |
| Client-side balancing | No extra hop | Complex trusted clients [@grpc-lb] |

## Troubleshooting

1. Compare per-backend request rate with per-backend connection count. Skewed requests, even connections: algorithm or stickiness. Skewed connections: L4 pinning.
2. Check target health reasons and whether all targets are unhealthy (fail open).
3. Correlate 5xx with deploy/deregistration times; compare drain delay to p99 request time.
4. Check for sticky cookies on the affected clients.

## Related topics

- [Proxies](topic:proxies): the forwarding mechanics behind L4/L7.
- [Cloud load balancers](topic:cloud-load-balancers): ALB/NLB specifics and metrics.
- [Anycast and global traffic](topic:anycast-global-traffic), [timeouts and retries](topic:timeouts-retries), [Kubernetes networking](topic:kubernetes-networking).

Defer: consistent-hash math, weighted algorithms beyond the above.
