---
domain: networking
topic: network-observability
type: guide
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
    anchors:
      - quote: "By default, the maximum aggregation interval is 10 minutes."
        supports: "Default max aggregation interval 10 minutes; 1 minute optional"
      - quote: "the aggregation interval is always 1 minute or less, regardless of the specified maximum aggregation interval"
        supports: "Nitro-based instances always aggregate in 1 minute or less"
      - quote: "typically delivers logs to CloudWatch Logs in about 5 minutes and to Amazon S3 in about 10 minutes"
        supports: "Delivery lag about 5 min (CloudWatch Logs) / 10 min (S3)"
      - quote: "the traffic was not allowed by the security groups or network ACLs, or packets arrived after the connection was closed"
        supports: "REJECT examples: SG/NACL denial or packets after close"
  - id: flow-limits
    title: "Flow log limitations (Amazon VPC User Guide)"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/flow-logs-limitations.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "Flow logs do not capture all IP traffic. The following types of traffic are not logged"
        supports: "Some traffic classes are never logged"
      - quote: "you can't associate a different IAM role with the flow log, or add or remove fields in the flow log record"
        supports: "Flow log record format cannot be changed after creation; replace the flow log"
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
    anchors:
      - quote: "The most useful statistics are Average and pNN.NN (percentiles)"
        supports: "TargetResponseTime useful statistics are Average and percentiles"
      - quote: "Using the Minimum will detect when targets are considered unhealthy by every node and Availability Zone of your load balancer"
        supports: "Minimum fires when every node and AZ sees targets unhealthy"
  - id: sre-monitoring
    title: "Monitoring Distributed Systems (Site Reliability Engineering)"
    url: https://sre.google/sre-book/monitoring-distributed-systems/
    org: Google
    accessed: 2026-12-02
    kind: engineering
    anchors:
      - quote: "it’s better to spend much more effort on catching symptoms than causes"
        supports: "Prioritise symptom alerting over cause alerting"
  - id: ss-man
    title: "ss(8) - Linux manual page"
    url: https://man7.org/linux/man-pages/man8/ss.8.html
    org: man7.org
    accessed: 2026-12-02
    kind: official-docs
---

## Why it matters

Most network incidents reach you as application symptoms: a timeout, a 502, a slow checkout. Observability decides whether you can say "network" or "application" in minutes instead of hours. This guide covers what to collect at host, load balancer and VPC level, and how to read it. Packet captures are in [packet analysis](topic:packet-analysis); the method for using these signals is [troubleshooting method](topic:troubleshooting-method).

## The 80/20

- Put most alerting effort on symptoms (user-visible errors and latency); alert on causes only when very definite and very imminent [@sre-monitoring].
- The load balancer metrics split "LB-generated" from "target-generated" errors; that is the cheapest network-versus-app discriminator [@alb-metrics].
- Flow logs tell you allowed versus rejected and rough volume per 5-tuple, minutes late; they carry no latency or retransmission fields, so they cannot say why something was slow (inference from the field list) [@flow-records].
- Per-connection RTT and retransmissions live on the host (`ss -ti`) [@ss-man].
- Probes from outside and inside the VPC localise a fault by comparing where they diverge.

Defer: eBPF-based collection ([eBPF and XDP](topic:ebpf-xdp)), flow-log cost tuning, distributed tracing.

## How it works

### Host: kernel TCP state

`ss -i` adds per-socket internals: `rto`, `rtt:<rtt>/<rttvar>`, `cwnd`, `ssthresh`, `mss`, `pmtu` [@ss-man]. Retransmission counts appear in the `timer:(...)` output of `ss -o`, not in the `-i` list [@ss-man]. `ss -s` summarises socket counts cheaply when there are too many sockets to list [@ss-man]. A rising rtt variance or retransmit count on one destination while others are stable points at that path.

### Load balancer: request-level metrics

For an ALB, `HTTPCode_ELB_5XX_Count` counts errors the load balancer originated; `HTTPCode_Target_5XX_Count` counts errors the targets returned [@alb-metrics]. `TargetConnectionErrorCount` counts connections the LB failed to establish to a target, excluding health checks [@alb-metrics]. `TargetResponseTime` is the time from request leaving the LB until the target starts its response headers; AWS lists Average and percentiles as the most useful statistics [@alb-metrics]. AWS recommends monitoring `UnHealthyHostCount` on the `Minimum` statistic, which detects targets considered unhealthy by every node and Availability Zone of the load balancer [@alb-metrics]. `ClientTLSNegotiationErrorCount` shows clients failing the handshake, for example from cipher mismatch or certificate verification [@alb-metrics]. `RejectedConnectionCount` means the LB hit its maximum connections [@alb-metrics]. Metrics are not reported when no requests flow, so a missing series can mean no traffic, not health [@alb-metrics].

### VPC: flow logs

A flow log attaches to a VPC, subnet or network interface, and captures accepted, rejected or all traffic [@flow-basics]. Each record is a per-interface 5-tuple aggregated over an interval: 10 minutes maximum by default, 1 minute optional, and always 1 minute or less on Nitro-based instances [@flow-records]. Delivery adds roughly 5 minutes (CloudWatch Logs) or 10 (S3), best effort [@flow-records]. The default format has the version 2 fields; extras such as `tcp-flags`, `pkt-srcaddr`, `flow-direction` and `traffic-path` need a custom format, and a flow log's format cannot be changed after creation [@flow-records][@flow-limits].

Fields that matter for reasoning:

| Field | Use |
|---|---|
| `action` | REJECT: for example a security group or NACL denial, or a packet after close [@flow-records] |
| `tcp-flags` | 2 = SYN only seen; 18 = SYN-ACK; 4 = RST; OR-ed per interval [@flow-records] |
| `pkt-srcaddr`, `pkt-dstaddr` | Original addresses behind NAT gateways or EKS pods [@flow-records] |
| `log-status` | NODATA (no traffic) versus SKIPDATA (records dropped by AWS) [@flow-records] |

Blind spots: DNS to the Amazon resolver, instance metadata, DHCP, ARP and mirrored source traffic are never logged [@flow-limits]. Traffic to a secondary private IP is shown against the primary unless you log `pkt-dstaddr` [@flow-limits].

### Probes

Black-box probes test what a user sees and suit paging; white-box signals catch problems hidden by retries [@sre-monitoring]. Design probes so a failure localises: run the same HTTP check from outside through the LB, from inside the VPC to the LB, and directly to a target. The step where it first fails names the segment. This layering is a derived design pattern, not from a source.

## Practical examples

Find who is being rejected to port 5432 (Athena or a log query over flow records; field order illustrative):

```
srcaddr dstaddr dstport tcp-flags action
10.0.4.17 10.0.9.5 5432 2 REJECT
```

Interpretation (derived): only a SYN (2) and REJECT means the first packet was denied; check security groups and NACLs on the destination interface before the application.

Per-connection health on a host:

```
ss -ti state established dst 10.0.9.5
```

Read `rtt`, `cwnd` and retransmission fields; compare with a healthy peer [@ss-man].

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| 502/504 spike, target 5xx flat | LB or path to target | ELB 5xx up and `TargetConnectionErrorCount` up [@alb-metrics] |
| 5xx from app, ELB 5xx flat | Application | Target 5xx up [@alb-metrics] |
| Flow log shows nothing for a flow | Class not logged, or delay | Check [@flow-limits] list; wait out delivery lag |
| REJECT with only SYN | SG/NACL deny | `tcp-flags`=2, `action`=REJECT |
| Dashboard flat during outage | No requests, no metric | Metrics absent when no traffic [@alb-metrics] |

## Trade-offs

- Flow log scope: VPC-wide is simple but costly; subnet or interface limits volume. Pricing is per ingested log data (pricing page not read).
- 1-minute aggregation gives finer resolution but more records [@flow-records].
- Alerting on cause signals (retransmits): the SRE book says to spend much more effort on symptoms and to alert on causes only when very definite and imminent [@sre-monitoring]. Cause graphs beside symptom alerts is our suggested practice (inference).

## Troubleshooting

1. Confirm the symptom on the LB: ELB-generated versus target-generated errors.
2. Check target health and `TargetConnectionErrorCount`.
3. Query flow logs for the 5-tuple: ACCEPT or REJECT, SYN-only or established.
4. On the host, `ss -ti` for rtt and retransmissions to the peer.
5. Run layered probes; the first failing segment is your suspect.
6. Escalate to captures ([packet analysis](topic:packet-analysis)).

## Related topics

- [Troubleshooting method](topic:troubleshooting-method): how to order these checks.
- [VPC fundamentals](topic:vpc-fundamentals): the SG/NACL rules flow logs report on.
- [Cloud load balancers](topic:cloud-load-balancers): source of the LB metrics.
- [Packet analysis](topic:packet-analysis): next step when metadata is not enough.
- [eBPF and XDP](topic:ebpf-xdp): deeper host collection. Defer.
