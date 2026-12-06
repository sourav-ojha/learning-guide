---
domain: networking
topic: cloud-load-balancers
type: notes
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
    anchors:
      - quote: "sets the idle timeout value for your load balancer to 60 seconds"
        supports: "ALB idle timeout default is 60 s"
      - quote: "sets the HTTP client keepalive duration value for load balancers to 3600 seconds"
        supports: "ALB client keepalive duration default is 3600 s"
      - quote: "The valid range is 60 to 604800 seconds"
        supports: "ALB client keepalive duration range 60 to 604800 s"
  - id: alb-trouble
    title: "Troubleshoot your Application Load Balancers"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-troubleshooting.html
    org: AWS
    accessed: 2026-12-03
    section: "The load balancer generates an HTTP error; A target generates an HTTP error"
    kind: official-docs
    anchors:
      - quote: "the connection timeout expired (10 seconds)"
        supports: "ALB 504: target connect timeout is 10 s"
      - quote: "Sending a TCP keep-alive does not prevent this timeout"
        supports: "ALB 408: TCP keepalive does not prevent the idle timeout"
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
      - quote: "The range is 2–10. The default is 5."
        supports: "ALB healthy threshold default is 5 (range 2-10)"
  - id: nlb
    title: "Elastic Load Balancing: Network Load Balancers"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/network/network-load-balancers.html
    org: AWS
    accessed: 2026-12-03
    section: "Connection idle timeout; Cross-zone load balancing; DNS name"
    kind: official-docs
    anchors:
      - quote: "The default idle timeout value for TCP flows is 350 seconds, but can be updated to any value between 60-6000 seconds"
        supports: "NLB TCP idle timeout default 350 s, range 60-6000 s"
      - quote: "idle timeout value for UDP flows to 120 seconds. This cannot be changed."
        supports: "NLB UDP flow idle timeout is fixed at 120 s"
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
      - quote: "With DNS failover, we remove the IP addresses of the unhealthy zones from the DNS hostname for the load balancer."
        supports: "DNS failover removes unhealthy zones' IPs from the load balancer DNS name"
      - quote: "you can specify a minimum count or percentage of targets that must be healthy"
        supports: "NLB health thresholds are configurable (default: healthy with at least one healthy target)"
      - quote: "The range is 0-3600 seconds. The default value is 300 seconds"
        supports: "NLB deregistration delay default 300 s (range 0-3600)"
---

## Core ideas

- AWS reference: ALB is L7 (HTTP/HTTPS, gRPC) and NLB is L4 (TCP, TLS, UDP, QUIC) [@nlb-tg][@alb-tg].
- Both publish per-AZ IP addresses in DNS (NLB: one per enabled AZ [@nlb]; ALB: zonal IPs [@alb-tg]); you hit a set of addresses, not one box.
- Most production errors come from timeout mismatches between client, balancer and target.
- Attribute errors with metrics: `HTTPCode_ELB_*` is balancer-generated, `HTTPCode_Target_*` is target-generated [@alb-trouble].
- Cross-zone behaviour differs: ALB always on at balancer level, NLB off by default [@alb-tg][@nlb].

## Key mechanisms

| Aspect | ALB | NLB |
|---|---|---|
| Idle timeout | 60 s default, 1 to 4000 s [@alb-attrs] | TCP 350 s default (60 to 6000 s), restarted by TCP keepalive packets; TLS 350 s fixed; UDP 120 s fixed [@nlb] |
| Idle expiry | Closes connection | Client gets TCP RST if it sends data [@nlb] |
| Cross-zone | Always on at LB level; per-target-group override [@alb-tg] | Off by default [@nlb] |
| Client IP to target | Not covered here | Default depends on target type and protocol [@nlb-tg] |
| Health fail-open | All targets unhealthy: send to all [@alb-health] | Optional DNS failover removes an unhealthy zone from DNS when healthy targets fall below your threshold [@nlb-tg] |

## Facts worth remembering

- ALB client keepalive duration: default 3600 s, range 60 to 604800 s [@alb-attrs].
- ALB health defaults: 30 s interval, 5 s timeout, 5 healthy, 2 unhealthy, code 200 [@alb-health].
- Deregistration delay default 300 s [@alb-tg][@nlb-tg].
- ALB 504 causes include 10 s target connect timeout and target idle timeout [@alb-trouble].
- NLB DNS failover record TTL 60 s [@nlb-tg].
- NLB TCP idle timeout above 350 s: set targets' ENI `TcpEstablishedTimeout` to at least the same value, or packets may be dropped [@nlb].

## Common misconceptions

- "502 means the app crashed." One documented cause is target keep-alive shorter than the ALB idle timeout [@alb-trouble].
- "TCP keepalive keeps idle connections alive." Not on ALB: it does not prevent the 408, so send at least 1 byte of data [@alb-trouble]. On NLB, TCP keepalive packets do restart the idle timeout [@nlb].
- "NLB behaves like ALB at L4." Idle expiry gives an RST when the next data packet arrives, not a clean close [@nlb].

## Practical implications

- AWS recommends the app idle timeout exceed the ALB idle timeout [@alb-attrs].
- Pick NLB for non-HTTP, UDP, or when you need L4 semantics; ALB for routing, auth, per-request balancing.
- Keep capacity in every AZ when cross-zone is off [@alb-tg].
- Raise deregistration delay above longest request [@alb-trouble].

## Terminology

- Target group: set of targets plus health check and routing settings.
- Deregistration delay: drain period before a target becomes `unused` [@alb-tg].
- Fail open: route to all targets when none are healthy [@alb-health].
- Client IP preservation: target sees client source address [@nlb-tg].
