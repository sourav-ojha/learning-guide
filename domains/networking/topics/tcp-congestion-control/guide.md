---
domain: networking
topic: tcp-congestion-control
type: guide
title: TCP congestion control
updated: 2026-12-03
references:
  - id: rfc5681
    title: "RFC 5681: TCP Congestion Control"
    url: https://www.rfc-editor.org/rfc/rfc5681
    org: IETF
    accessed: 2026-12-03
    section: "3.1 Slow Start and Congestion Avoidance; 3.2 Fast Retransmit/Fast Recovery"
    kind: spec
    anchors:
      - quote: "a TCP MUST NOT send data with a sequence number higher than the sum of the highest acknowledged sequence number and the minimum of cwnd and rwnd"
        supports: "Sender data in flight is capped by min(cwnd, receiver window)"
      - quote: "The initial value of ssthresh SHOULD be set arbitrarily high"
        supports: "Initial ssthresh should be arbitrarily high"
      - quote: "cwnd MUST be set to no more than the loss window, LW, which equals 1 full-sized segment"
        supports: "After a retransmission timeout cwnd is set to no more than one full-sized segment"
      - quote: "ssthresh MUST be set to no more than the value given in equation (4): ssthresh = max (FlightSize / 2, 2*SMSS)"
        supports: "ssthresh on loss detection is at most max(FlightSize/2, 2*SMSS)"
      - quote: "IW, the initial value of cwnd, MUST be set using the following guidelines as an upper bound."
        supports: "Initial window is 2 to 4 segments depending on SMSS"
      - quote: "During slow start, a TCP increments cwnd by at most SMSS bytes for each ACK received that cumulatively acknowledges new data."
        supports: "While cwnd < ssthresh each ACK grows cwnd by at most one SMSS"
      - quote: "During congestion avoidance, cwnd is incremented by roughly 1 full- sized segment per round-trip time (RTT)."
        supports: "Above ssthresh growth is about one SMSS per RTT"
  - id: rfc9438
    title: "RFC 9438: CUBIC for Fast and Long-Distance Networks"
    url: https://www.rfc-editor.org/rfc/rfc9438
    org: IETF
    accessed: 2026-12-03
    section: "3.3 Principle 3 for RTT-Fairness; 4.2 Window Increase; 4.3 Reno-Friendly Region; 4.6 Multiplicative Decrease; 5.1 Fairness to Reno"
    kind: spec
    anchors:
      - quote: "CUBIC sets the multiplicative window decrease factor to 0.7, whereas Reno uses 0.5"
        supports: "CUBIC decrease factor 0.7 vs Reno 0.5"
      - quote: "CUBIC maintains a window increase rate that is independent of RTTs outside the Reno-friendly region"
        supports: "CUBIC growth does not depend on RTT outside the Reno-friendly region"
      - quote: "achieves at least the same throughput as Reno in small-BDP networks"
        supports: "The Reno-friendly region ensures CUBIC gets at least Reno's throughput on small-BDP paths"
  - id: rfc6928
    title: "RFC 6928: Increasing TCP's Initial Window"
    url: https://www.rfc-editor.org/rfc/rfc6928
    org: IETF
    published: 2013-04
    accessed: 2026-12-03
    section: "2 TCP Modification; 5.1 Reducing Latency; 8 Mitigation of Negative Impact; 12 Usage and Deployment Recommendations"
    kind: spec
    anchors:
      - quote: "MUST NOT be turned on by default on systems without such monitoring capabilities"
        supports: "Larger initial window must not be on by default without monitoring"
      - quote: "reduces the total transfer time for data sets greater than 4 KB by up to 4 round trips"
        supports: "IW10 vs IW3 saves up to 4 round trips for transfers over 4 KB"
      - quote: "assuming infinite bandwidth, no packet loss, and the standard delayed ACKs with large delayed-ACK timer"
        supports: "RFC 6928's table assumes delayed ACKs, so its round-trip counts differ from an every-segment-ACKed model"
  - id: bbr-draft
    title: "BBR Congestion Control (draft-ietf-ccwg-bbr-07, Internet-Draft)"
    url: https://datatracker.ietf.org/doc/html/draft-ietf-ccwg-bbr
    org: IETF
    author: N. Cardwell, I. Swett, J. Beshay
    accessed: 2026-12-03
    section: "Abstract; 1 Introduction; 2.9 Network Path Model Parameters; 5.1 State Machine"
    kind: spec
    anchors:
      - quote: "The windowed minimum round-trip time sample measured over the last BBR.MinRTTFilterLen = 10 seconds"
        supports: "BBR min_rtt is a windowed minimum over 10 seconds"
  - id: man-ss
    title: "ss(8) - Linux manual page"
    url: https://man7.org/linux/man-pages/man8/ss.8.html
    org: man7.org (Linux man-pages)
    accessed: 2026-12-03
    section: "-i, --info"
    kind: official-docs
---

## Why it matters

Flow control protects the receiver; congestion control protects the network, and it decides how fast a TCP connection actually goes. It explains why a fat link serves a small response slowly, why throughput collapses on a lossy path, and why bufferbloat inflates tail latency.

## The 80/20

- The sender caps data in flight at min(cwnd, receiver window) and learns the right size by probing [@rfc5681].
- Every new connection starts in slow start; for short transfers the number of round trips is what you pay for.
- Loss-based algorithms (Reno, CUBIC) treat loss as the signal and back off; BBR builds a model of bandwidth and minimum RTT instead [@bbr-draft].
- Full-speed throughput needs in-flight data of about the bandwidth-delay product.
- Retransmission timeouts hurt far more than fast retransmit: cwnd drops to one full-sized segment [@rfc5681].

Defer: CUBIC and BBR internals, ECN, QUIC's user-space congestion control.

## How it works

### Slow start and congestion avoidance

cwnd begins at the initial window, 2 to 4 segments in RFC 5681 depending on SMSS [@rfc5681]. While cwnd < ssthresh each ACK grows it by at most one SMSS (inference: roughly doubling per RTT when every segment is acknowledged); above ssthresh growth is about one SMSS per RTT [@rfc5681]. Initial ssthresh should be arbitrarily high [@rfc5681]; inference: the first exit from slow start is then normally a loss.

RFC 6928 raised the initial window to min(10 MSS, max(2 MSS, 14600)). It is Experimental, a sender may use less, it saves up to 4 round trips (IW 3 versus IW 10) on transfers over 4 KB, and the RFC states it must not be on by default without monitoring [@rfc6928]. Its stated risks are buffer overrun and packet drop in routers with small buffers, and, combined with many parallel connections, more burstiness and unfairness to other traffic [@rfc6928].

### Loss recovery

Three duplicate ACKs indicate a likely loss. The sender sets ssthresh to no more than max(FlightSize/2, 2 SMSS), retransmits, sets cwnd = ssthresh + 3 SMSS, inflates by one per further duplicate ACK, and deflates to ssthresh when new data is acknowledged [@rfc5681]. If the retransmission timer fires, cwnd is set to no more than one full-sized segment and slow start restarts [@rfc5681]. This is why a lost tail packet (no later data to generate duplicate ACKs) is expensive.

### CUBIC

Window growth is a cubic function of time since the last congestion event, concave toward the previous maximum then convex beyond it; each ACK targets the window one RTT ahead [@rfc9438]. Constants: C = 0.4, decrease factor 0.7 against Reno's 0.5 [@rfc9438]. Growth does not depend on RTT outside the Reno-friendly region, which exists so CUBIC gets at least Reno's throughput on small-BDP paths [@rfc9438].

### BBR

BBR estimates bottleneck bandwidth (windowed max of delivery rate) and propagation RTT (windowed min over 10 s), whose product is the BDP [@bbr-draft]. It is meant to give higher throughput on shallow-buffer or randomly lossy paths and lower queueing delay on deep-buffer paths [@bbr-draft]. States: Startup (exponential search), Drain, ProbeBW (steady cycling) and ProbeRTT (briefly cut inflight to refresh min RTT) [@bbr-draft]. The document I read is an IETF Internet-Draft, not an RFC [@bbr-draft].

## Practical examples

Worked calculation (derivation, assumes 100 ms RTT, 1460-byte MSS, IW 10, no loss, ACK-clocked doubling):

```
round 1: 10 segments  (cumulative 10)
round 2: 20           (cumulative 30)
round 3: 40           (cumulative 70 = about 102 KB)
```

A 100 KB response needs 3 data round trips (300 ms) plus 1 RTT for the handshake, whatever the link speed. With IW 3 (cumulative 3, 9, 21, 45, 93 segments) the same response needs 5 data rounds, so IW 10 saves 2 RTTs here. RFC 6928's own table assumes delayed ACKs, so its counts differ: 33 segments take 3 round trips at IW 10 and 5 at IW 3 [@rfc6928].

BDP (derivation): 100 Mbit/s at 50 ms RTT is 12.5 MB/s x 0.05 s = 625 KB in flight to fill the pipe; a window cap or bad buffer sizing below that limits throughput.

Inspect on Linux (output shape only; field names are those of `ss`, values are examples):

```bash
ss -ti dst 203.0.113.10
# cubic wscale:7,7 rto:204 rtt:21.5/3 cwnd:10 ssthresh:...
sysctl net.ipv4.tcp_congestion_control   # which algorithm new connections use
```

Per ss(8), `-i` shows the congestion algorithm name, `wscale` (the man page writes the two scale values as `<snd>:<rcv>`; the sample above uses a comma, this guide did not check which versions print which separator), `rto` (milliseconds), `rtt:<rtt>/<rttvar>` (milliseconds), `cwnd` and `ssthresh` [@man-ss].

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Small responses slow on a fast link | Round trips of slow start | Count RTTs in a packet capture |
| Throughput sawtooth | Loss-driven cuts | cwnd drops with retransmits |
| Multi-RTT stalls | RTO, not fast retransmit | Retransmit after timer, cwnd to 1 [@rfc5681] |
| Large IW bursts dropped | Shallow buffers [@rfc6928] | Loss in the first RTTs of connections |
| Latency rises under load | Queue filling by loss-based sender | Ping under load vs idle |

## Trade-offs

- **Initial window.** Bigger saves round trips but risks bursts and is meant to be monitored [@rfc6928].
- **Loss-based vs model-based.** CUBIC is the long-standing default and well understood; BBR targets lossy and bufferbloated paths but its spec is still a draft with open items such as ECN response [@bbr-draft].
- **Fairness.** Mixed algorithms share a bottleneck; CUBIC includes a Reno-friendly mode for fairness [@rfc9438]. How BBR and CUBIC share is not covered by what I read.

## Troubleshooting

1. Establish whether the bottleneck is window (cwnd, receive window, BDP) or loss.
2. On the sender, read cwnd, RTT and retransmits per connection.
3. In a capture, look for duplicate ACKs vs timer-based retransmits.
4. Test one change at a time (algorithm, IW) on a canary; measure p50 and p99.

## Related topics

- [TCP](topic:tcp): windows, retransmission, SACK.
- [Latency and performance](topic:latency-performance): bufferbloat, RTT decomposition.
- [QUIC](topic:quic): its own congestion control.
- [Packet analysis](topic:packet-analysis): reading retransmits in captures.

Defer: ECN, pacing details, congestion control in QUIC.
