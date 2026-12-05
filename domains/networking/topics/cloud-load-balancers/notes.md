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
  - id: alb-trouble
    title: "Troubleshoot your Application Load Balancers"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-troubleshooting.html
    org: AWS
    accessed: 2026-12-03
    section: "The load balancer generates an HTTP error; A target generates an HTTP error"
    kind: official-docs
  - id: alb-tg
    title: "Edit target group attributes for your Application Load Balancer"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-target-group-attributes.html
    org: AWS
    accessed: 2026-12-03
    section: "Deregistration delay; Cross-zone load balancing"
    kind: official-docs
  - id: alb-health
    title: "Health checks for Application Load Balancer target groups"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/target-group-health-checks.html
    org: AWS
    accessed: 2026-12-02
    section: "Health check settings"
    kind: official-docs
  - id: nlb
    title: "Elastic Load Balancing: Network Load Balancers"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/network/network-load-balancers.html
    org: AWS
    accessed: 2026-12-03
    section: "Connection idle timeout; Cross-zone load balancing; DNS name"
    kind: official-docs
  - id: nlb-tg
    title: "Target groups for your Network Load Balancers"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/network/load-balancer-target-groups.html
    org: AWS
    accessed: 2026-12-02
    section: "Target group attributes; Target group health"
    kind: official-docs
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
| Health fail-open | All targets unhealthy: send to all [@alb-health] | Zone removed from DNS when below threshold [@nlb-tg] |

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
