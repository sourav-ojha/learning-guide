---
domain: networking
topic: network-observability
type: notes
title: Network observability
updated: 2026-12-02
references:
  - id: flow-records
    title: "Flow log records - Amazon VPC User Guide"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/flow-log-records.html
    org: AWS
    accessed: 2026-12-02
    section: "Aggregation interval; Available fields"
    kind: official-docs
  - id: flow-limits
    title: "Flow log limitations (Amazon VPC User Guide)"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/flow-logs-limitations.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
  - id: flow-basics
    title: "Flow logs basics - Amazon VPC User Guide"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/flow-logs-basics.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
  - id: alb-metrics
    title: "CloudWatch metrics for your Application Load Balancer"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-cloudwatch-metrics.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
  - id: sre-monitoring
    title: "Monitoring Distributed Systems (Site Reliability Engineering)"
    url: https://sre.google/sre-book/monitoring-distributed-systems/
    org: Google
    accessed: 2026-12-02
    kind: engineering
  - id: ss-man
    title: "ss(8) - Linux manual page"
    url: https://man7.org/linux/man-pages/man8/ss.8.html
    org: man7.org
    accessed: 2026-12-02
    kind: official-docs
---

## Core ideas

- Collect at three vantage points: host (kernel TCP state), load balancer (requests, connection errors, health), VPC (per-interface flow records). Each sees faults the others cannot.
- Page on symptoms users feel (errors, latency); keep cause-level network signals as debugging aids [@sre-monitoring].
- Flow logs are metadata, not packets, and are aggregated and delayed. They answer "was this 5-tuple allowed and did it carry bytes", not "why was it slow" [@flow-records].
- A probe that sees the whole path from outside (black-box) tells you something is wrong now; internal metrics (white-box) show imminent problems and failures hidden by retries [@sre-monitoring].
- The load balancer separates "the LB produced this error" from "the target produced it", which is the first network-versus-application split [@alb-metrics].

## Key mechanisms

| Layer | Signal | What it tells you |
|---|---|---|
| Host | `ss -ti` rtt, retrans, cwnd | Per-connection path quality [@ss-man] |
| Host | `ss -s`, state filters | Socket counts without parsing /proc/net/tcp [@ss-man] |
| LB | `TargetConnectionErrorCount` | LB could not open a connection to a target [@alb-metrics] |
| LB | `HTTPCode_ELB_5XX_Count` vs `HTTPCode_Target_5XX_Count` | Who generated the 5xx [@alb-metrics] |
| VPC | flow log `action`, `tcp-flags` | Allowed or rejected; SYN-only versus established [@flow-records] |

## Facts worth remembering

- Flow log max aggregation interval is 10 minutes by default, 1 minute optional; on Nitro instances it is always 1 minute or less [@flow-records].
- Delivery is typically about 5 minutes to CloudWatch Logs and about 10 to S3, best effort [@flow-records].
- `action` is ACCEPT or REJECT; REJECT covers security group or network ACL denial and also packets arriving after the connection closed [@flow-records].
- `tcp-flags` records only FIN (1), SYN (2), RST (4), SYN-ACK (18), OR-ed over the interval; ACK and PSH are not recorded [@flow-records].
- Not logged: Amazon DNS server traffic, instance metadata (169.254.169.254), Time Sync, DHCP, ARP, mirrored source traffic [@flow-limits].
- ALB metrics exclude health check requests, and are published only while requests flow, at 60-second intervals [@alb-metrics].
- Flow logs can be created for a VPC, subnet or network interface, and for ELB, NAT gateway and transit gateway interfaces [@flow-basics].

## Common misconceptions

- "Flow logs show packet loss." They show per-interval counts and allow or reject; no retransmission or latency data [@flow-records].
- "No flow record means no traffic." Several traffic classes are never logged, such as DNS to the Amazon resolver [@flow-limits].
- "ACCEPT means the app got it." ACCEPT reflects the security group and ACL decision; the process may still have refused it (inference from the field definitions).
- "A 502 at the LB is an app bug." Compare ELB-generated and target-generated counts first [@alb-metrics].

## Practical implications

- Enable flow logs on the interface or subnet you suspect before the incident; a log cannot be reconfigured later, only replaced [@flow-limits].
- Include `pkt-srcaddr`/`pkt-dstaddr` when NAT or EKS pods are in the path [@flow-records].
- Alert on user-visible symptoms; graph `TargetConnectionErrorCount` and retransmissions beside them for diagnosis.
- Probe from outside the VPC and from inside, and compare.

## Terminology

- Flow log: per-interface record of an aggregated 5-tuple flow.
- Black-box monitoring: testing what a user sees from outside [@sre-monitoring].
- White-box monitoring: using system internals such as logs and counters [@sre-monitoring].
- Aggregation interval: the capture window over which one flow record is built [@flow-records].
