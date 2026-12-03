---
domain: networking
topic: tcp-congestion-control
type: notes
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
  - id: rfc9438
    title: "RFC 9438: CUBIC for Fast and Long-Distance Networks"
    url: https://www.rfc-editor.org/rfc/rfc9438
    org: IETF
    accessed: 2026-12-03
    section: "3.3 Principle 3 for RTT-Fairness; 4.2 Window Increase; 4.3 Reno-Friendly Region; 4.6 Multiplicative Decrease; 5.1 Fairness to Reno"
    kind: spec
  - id: rfc6928
    title: "RFC 6928: Increasing TCP's Initial Window"
    url: https://www.rfc-editor.org/rfc/rfc6928
    org: IETF
    published: 2013-04
    accessed: 2026-12-03
    section: "2 TCP Modification; 5.1 Reducing Latency; 8 Mitigation of Negative Impact; 12 Usage and Deployment Recommendations"
    kind: spec
  - id: bbr-draft
    title: "BBR Congestion Control (draft-ietf-ccwg-bbr-07, Internet-Draft)"
    url: https://datatracker.ietf.org/doc/html/draft-ietf-ccwg-bbr
    org: IETF
    author: N. Cardwell, I. Swett, J. Beshay
    accessed: 2026-12-03
    section: "Abstract; 1 Introduction; 2.9 Network Path Model Parameters; 5.1 State Machine"
    kind: spec
---

## Core ideas

- The sender limits unacknowledged data to a congestion window (cwnd) it adjusts itself, in addition to the receiver's window. Throughput is about window divided by RTT (derivation).
- Classic loss-based control: grow until loss, cut, repeat [@rfc5681]. CUBIC does this with a cubic growth curve [@rfc9438]; BBR instead models bandwidth and minimum RTT [@bbr-draft].
- Short transfers are dominated by slow start and the initial window, not by link speed.
- The algorithm is chosen per sender, so it shapes what the receiver of your data experiences.

## Key mechanisms

- **Slow start** while cwnd < ssthresh: cwnd grows by up to one SMSS per ACK, so roughly doubling per RTT [@rfc5681].
- **Congestion avoidance** above ssthresh: about one SMSS per RTT [@rfc5681].
- **Fast retransmit/recovery** on three duplicate ACKs: ssthresh = max(FlightSize/2, 2 SMSS), retransmit, continue without collapsing the window [@rfc5681].
- **Timeout** (RTO): cwnd falls to one segment and slow start restarts [@rfc5681].
- **CUBIC** window grows as a cubic function of time since the last congestion event; decrease factor 0.7 [@rfc9438].
- **BBR** states: Startup, Drain, ProbeBW, ProbeRTT [@bbr-draft].

## Facts worth remembering

| Fact | Value |
|---|---|
| RFC 5681 initial window | 2 to 4 segments depending on SMSS [@rfc5681] |
| RFC 6928 initial window | min(10 MSS, max(2 MSS, 14600 bytes)); experimental, MAY be smaller [@rfc6928] |
| CUBIC constants | C = 0.4, beta = 0.7 (SHOULD) [@rfc9438] |
| Reno decrease | 0.5 [@rfc9438] |
| BBR window of estimates | min_rtt over 10 s; ProbeRTT costs about 1% bandwidth by design [@bbr-draft] |
| BBR status | IETF Internet-Draft, intended Experimental [@bbr-draft] |

## Common misconceptions

- **"Bigger pipe, faster small downloads."** A 100 KB response is bounded by RTTs of slow start, not bandwidth (see guide).
- **"Loss always means congestion."** That is the loss-based assumption; BBR claims better throughput on randomly lossy paths [@bbr-draft].
- **"CUBIC is slower with high RTT."** CUBIC's window increase is independent of RTT outside the Reno-friendly region [@rfc9438].
- **"Initial window of 10 is the standard."** RFC 6928 is Experimental and says it must not be on by default without monitoring [@rfc6928].

## Practical implications

- Reduce round trips (connection reuse, closer servers) before tuning algorithms.
- Algorithm and initial window are per-host OS settings; check them on the sending side (Linux commands in the guide).
- Retransmissions and RTO events in `ss -ti` point to loss, not bandwidth.

## Terminology

| Term | Meaning |
|---|---|
| cwnd | Sender's congestion window, bytes allowed in flight |
| ssthresh | Threshold between slow start and congestion avoidance |
| BDP | Bandwidth times minimum RTT: bytes needed in flight to fill the path |
| Duplicate ACK | Repeated ACK for the same number, evidence of a gap |
| Pacing | Spreading packets over time instead of bursting |
