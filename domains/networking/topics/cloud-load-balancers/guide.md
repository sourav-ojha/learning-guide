---
domain: networking
topic: cloud-load-balancers
type: guide
title: Cloud load balancers in practice
updated: 2026-12-03
references:
  - id: alb-attrs
    title: "Elastic Load Balancing: Edit attributes for your Application Load Balancer"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-load-balancer-attributes.html
    org: AWS
    accessed: 2026-12-03
    section: "Connection idle timeout; HTTP client keepalive duration"
    kind: official-docs
    volatility: fast
    verify_by: 2027-06-01
    anchors:
      - quote: "we also recommend that you configure the idle timeout of your application to be larger"
        supports: "Application idle timeout should exceed the ALB idle timeout (recommendation, not requirement)"
      - quote: "sets the idle timeout value for your load balancer to 60 seconds"
        supports: "ALB idle timeout default is 60 s"
  - id: alb-trouble
    title: "Troubleshoot your Application Load Balancers"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-troubleshooting.html
    org: AWS
    accessed: 2026-12-03
    section: "The load balancer generates an HTTP error; A target generates an HTTP error"
    kind: official-docs
    volatility: fast
    verify_by: 2027-06-01
    anchors:
      - quote: "Sending a TCP keep-alive does not prevent this timeout"
        supports: "ALB 408: TCP keepalive does not prevent the idle timeout"
      - quote: "the connection timeout expired (10 seconds)"
        supports: "ALB 504: target connect timeout is 10 s"
      - quote: "the client closed the connection with the load balancer before the idle timeout period elapsed"
        supports: "HTTP 460 means the client gave up before the idle timeout; keep client timeouts above the ALB idle timeout"
      - quote: "Check whether the keep-alive duration of the target is shorter than the idle timeout value of the load balancer."
        supports: "Application keep-alive must exceed the ALB idle timeout"
  - id: alb-tg
    title: "Edit target group attributes for your Application Load Balancer"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-target-group-attributes.html
    org: AWS
    accessed: 2026-12-03
    section: "Deregistration delay; Cross-zone load balancing"
    kind: official-docs
    anchors:
      - quote: "By default, Elastic Load Balancing waits 300 seconds before completing the deregistration process"
        supports: "ALB deregistration delay defaults to 300 s"
      - quote: "each load balancer node distributes traffic only across the registered targets in its Availability Zone"
        supports: "With cross-zone off, each node sends traffic only to targets in its own zone"
      - quote: "this triggers a 503 error for all HTTP requests that enter the empty Availability Zone"
        supports: "With cross-zone off, an empty AZ yields 503s for requests entering that zone; avoid subnets without targets"
  - id: alb-health
    title: "Health checks for Application Load Balancer target groups"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/target-group-health-checks.html
    org: AWS
    accessed: 2026-12-02
    section: "Health check settings"
    kind: official-docs
    anchors:
      - quote: "the load balancer fails open"
        supports: "When all targets fail health checks in all enabled AZs, the ALB fails open"
  - id: nlb
    title: "Elastic Load Balancing: Network Load Balancers"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/network/network-load-balancers.html
    org: AWS
    accessed: 2026-12-03
    section: "Connection idle timeout; Cross-zone load balancing; DNS name"
    kind: official-docs
    volatility: fast
    verify_by: 2027-06-01
    anchors:
      - quote: "restart the idle timeout"
        supports: "NLB TCP keepalive restarts the idle timer"
      - quote: "The default idle timeout value for TCP flows is 350 seconds, but can be updated to any value between 60-6000 seconds"
        supports: "NLB TCP idle timeout default 350 s, range 60-6000 s"
      - quote: "is set to a value equal to or greater than the Network Load Balancer idle timeout"
        supports: "Target ENI TcpEstablishedTimeout must be at least the NLB idle timeout"
      - quote: "Indicates whether cross-zone load balancing is enabled. The default is false"
        supports: "NLB cross-zone load balancing defaults to off"
      - quote: "Elastic Load Balancing sets the idle timeout value for UDP flows to 120 seconds."
        supports: "NLB UDP flows idle out at 120 s"
      - quote: "Indicates whether cross-zone load balancing is enabled. The default is false"
        supports: "NLB cross-zone is off by default; NLB defaults to off"
  - id: nlb-tg
    title: "Target groups for your Network Load Balancers"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/network/load-balancer-target-groups.html
    org: AWS
    accessed: 2026-12-02
    section: "Target group attributes; Target group health"
    kind: official-docs
    anchors:
      - quote: "until the time-to-live (TTL) in the DNS record expires (60 seconds)"
        supports: "NLB DNS failover record TTL is 60 s"
      - quote: "The default is disabled if the target group type is IP address and the target group protocol is TCP or TLS. Otherwise, the default is enabled."
        supports: "NLB client IP preservation defaults to disabled for ip target groups with TCP or TLS, otherwise enabled"
  - id: alb-logs
    title: "Access logs for your Application Load Balancer"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-access-logs.html
    org: AWS
    accessed: 2026-12-03
    section: "Access log entries; Syntax; Error reason codes"
    kind: official-docs
---

## Why it matters

Managed balancers remove the operations burden but keep the failure modes: idle-timeout races that surface as sporadic 502s, deploys that drop requests, and a zone failure that turns into a regional brownout. The reference here is AWS Elastic Load Balancing.

## The 80/20

- **ALB is L7, NLB is L4.** Choose by protocol and by what you need to do per request, not by speed folklore.
- **Timeouts should nest:** AWS recommends the application idle timeout exceed the ALB idle timeout (60 s default); otherwise the ALB may return 502 [@alb-attrs][@alb-trouble].
- **Attribute the error before debugging.** ELB-generated vs target-generated status counts tell you which side to inspect [@alb-trouble].
- **Drain on deploy:** deregistration delay (300 s default) must cover your longest request [@alb-tg].
- **Cross-zone is a capacity decision:** it spreads load but couples zones [@alb-tg].

Defer: ALB authentication actions, WAF integration, target optimizer, Lambda targets, LCU pricing.

## How it works

### ALB versus NLB

ALB terminates HTTP and routes per request using listener rules; NLB forwards TCP/TLS/UDP flows (also QUIC) to targets [@nlb-tg]. NLB tracks connection state and preserves the client IP by default, except that for `ip` target groups with TCP or TLS the default is disabled [@nlb-tg]. Choose NLB for non-HTTP protocols, UDP, or when you need L4 behaviour; ALB for host/path routing, per-request balancing, and gRPC (a target-group protocol version) [@alb-tg]. [Load balancing](topic:load-balancing) explains why per-request versus per-connection matters.

### Nodes, zones and DNS

An NLB has one IP address per enabled AZ, and its DNS name resolves to them [@nlb]; an ALB likewise exposes zonal IP addresses through DNS, even for empty subnets [@alb-tg]. Cross-zone off: each node uses only targets in its own AZ; on: all enabled AZs. ALB has it always on at balancer level with a per-target-group override; NLB defaults to off [@alb-tg][@nlb]. With it off, an empty AZ yields 503s for requests entering that zone, so never leave a subnet without targets [@alb-tg].

### Idle timeouts

ALB closes a connection idle past 60 s (default; 1 to 4000 s). AWS recommends the application idle timeout exceed the balancer's; otherwise the ALB may send a request on a connection the target just closed and return 502 [@alb-attrs]. HTTP/2 PING frames do not reset the timer [@alb-attrs]. On ALB, a client that sends nothing before the timeout gets 408, and TCP keepalive does not prevent it; send at least 1 byte of data [@alb-trouble]. NLB tracks TCP flows for 350 s by default (60 to 6000 s); after expiry, the client receives a TCP RST if it sends data, but TCP keepalive packets from the client or target restart the idle timeout [@nlb]. If you set it above 350 s, set the targets' ENI connection-tracking timeout (`TcpEstablishedTimeout`) to at least the same value; otherwise the target's network interface may drop the tracking entry and packets on the connection are dropped [@nlb]. TLS listeners are fixed at 350 s; UDP flows at 120 s [@nlb].

### Health checks and target group health

Defaults and fail-open are covered in [load balancing](topic:load-balancing) [@alb-health]. NLB adds thresholds: below a minimum healthy count, a zone can be removed from DNS (DNS failover) and/or traffic routed to all targets including unhealthy ones (routing failover) [@nlb-tg]. DNS caches can keep the old IPs until the 60 s TTL expires [@nlb-tg].

### Deregistration

Deregistering sets the target `draining`; after the delay (default 300 s) it becomes `unused`. If a deregistering target closes connections early, clients see 5xx [@alb-tg]. Requests cut when the delay elapses surface as 502 [@alb-trouble].

## Practical examples

Raise ALB idle timeout (command shape from the docs; not run here):

```
aws elbv2 modify-load-balancer-attributes \
  --load-balancer-arn <arn> \
  --attributes "Key=idle_timeout.timeout_seconds,Value=120"
```

Worked rule (derivation): if the ALB idle timeout is 120 s, set the application keep-alive above 120 s (for example 121 s), and keep client timeouts above 120 s, or expect HTTP 460 when a client gives up first [@alb-trouble].

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Sporadic 502 on idle-then-reused connections | Target keep-alive shorter than ALB idle timeout [@alb-trouble] | `HTTPCode_ELB_502_Count` up, target logs show no request |
| 502 at deploy | Delay elapsed mid-request, or target closed early [@alb-trouble] | Time aligns with deregistration |
| 504 | Connect timeout 10 s, or target idle timeout; NACL ephemeral ports [@alb-trouble] | Access logs, target connect test |
| 503 | No registered/usable targets; empty AZ with cross-zone off [@alb-trouble][@alb-tg] | Target group state |
| 460 | Client gave up before balancer idle timeout [@alb-trouble] | Client timeout config |
| Unhealthy targets, app fine | Security group/NACL, wrong path or success code, host header [@alb-trouble] | Reason code in target health |
| NLB: RST after quiet period | Idle past the timeout (350 s default) with no keepalive [@nlb] | Long-idle flows |

## Trade-offs

| Decision | Option A | Option B |
|---|---|---|
| Balancer | ALB: routing, per-request | NLB: L4, UDP, TCP passthrough |
| Cross-zone | On: even load, resilient to uneven capacity | Off: zone isolation, needs per-AZ capacity [@alb-tg] |
| Idle timeout | Long: tolerates slow clients, holds connections | Short: frees resources, more resets |
| Client keepalive duration | Long: fewer reconnects | Short: faster recovery after zonal shift [@alb-attrs] |

## Troubleshooting

1. Split errors: `HTTPCode_ELB_4XX/5XX` (balancer-generated) versus `HTTPCode_Target_4XX/5XX` (forwarded from targets) [@alb-trouble].
2. For ELB 5xx, read the code table: 502 (reset/FIN/malformed), 503 (no targets), 504 (timeouts) [@alb-trouble].
3. Compare timestamps with deployments and idle gaps.
4. Check target health reason codes, then security groups, NACLs and the health path.
5. For client-facing timing, use access log processing-time fields; POST body time lands in a different field depending on whether WAF is attached [@alb-trouble].
6. In ALB access logs, compare `elb_status_code` (balancer response) with `target_status_code` (target response, `-` if none was recorded); `error_reason` holds a code for failed authenticate, JWT, weighted target group, Lambda and WAF requests [@alb-logs].

## Related topics

- [Load balancing](topic:load-balancing): algorithms and draining theory.
- [Connection management](topic:connection-management): keep-alive and pooling.
- [Kubernetes networking](topic:kubernetes-networking): ingress and service balancers.

Defer: per-vendor quotas and pricing.
