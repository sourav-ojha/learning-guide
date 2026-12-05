---
domain: networking
topic: latency-performance
type: notes
title: Network latency and performance
updated: 2026-12-03
references:
  - id: curl-manpage
    title: "curl.1 the man page"
    url: https://curl.se/docs/manpage.html
    org: curl project
    accessed: 2026-12-02
    section: "-w, --write-out"
    kind: official-docs
    anchors:
      - quote: "time_namelookup the time, in seconds, it took from the start until the name resolving was completed"
        supports: "curl timers are measured from the start of the transfer (cumulative); namelookup is DNS completion"
      - quote: "time_connect the time, in seconds, it took from the start until the TCP connect to the remote host (or proxy) was completed"
        supports: "time_connect is cumulative from start, so TCP stage = connect minus namelookup (derivation)"
      - quote: "time_starttransfer the time, in seconds, it took from the start until the first byte was received"
        supports: "TTFB is curl's time_starttransfer"
  - id: rfc6928
    title: "RFC 6928: Increasing TCP's Initial Window"
    url: https://www.rfc-editor.org/rfc/rfc6928
    org: IETF
    author: J. Chu, N. Dukkipati, Y. Cheng, M. Mathis
    published: 2013-04
    accessed: 2026-12-03
    section: "1 Introduction; 2 TCP Modification; 5.1 Reducing Latency"
    kind: spec
    anchors:
      - quote: "This increase is optional: a TCP may start with an initial window that is smaller than 10 segments"
        supports: "the larger initial window is optional, a sender setting"
      - quote: "upper bound for the initial window will be min (10*MSS, max (2*MSS, 14600))"
        supports: "initial window of up to 10 segments, max 14600 bytes"
      - quote: "reduces the total transfer time for data sets greater than 4 KB by up to 4 round trips"
        supports: "raising IW from 3 to 10 saves up to 4 round trips for transfers over 4 KB"
      - quote: "assuming infinite bandwidth, no packet loss, and the standard delayed ACKs"
        supports: "assumptions behind the 33-segment table (3 vs 5 round trips)"
      - quote: "| 25 | 5 | 2 | | 33 | 5 | 3 |"
        supports: "RFC 6928 table rows (total segments, IW=3 round trips, IW=10 round trips): 33 segments need 5 round trips with IW=3 and 3 with IW=10"
      - quote: "category: Experimental"
        supports: "RFC 6928 has Experimental status"
  - id: rfc8290
    title: "RFC 8290: The Flow Queue CoDel Packet Scheduler and Active Queue Management Algorithm"
    url: https://www.rfc-editor.org/rfc/rfc8290
    org: IETF
    author: T. Hoeiland-Joergensen, P. McKenney, D. Taht, J. Gettys, E. Dumazet
    published: 2018-01
    accessed: 2026-12-03
    section: "Abstract; 1 Introduction; 2 CoDel"
    kind: spec
    anchors:
      - quote: "reduces the impact of head-of-line blocking from bursty traffic"
        supports: "FQ-CoDel mixes flows and limits head-of-line blocking"
      - quote: "It provides isolation for low-rate traffic such as DNS, web, and videoconferencing traffic"
        supports: "small flows like DNS and web are isolated from bulk transfers"
      - quote: "by keeping queue lengths short"
        supports: "FQ-CoDel keeps queues short"
  - id: tail-at-scale
    title: "The Tail at Scale"
    url: https://research.google/pubs/the-tail-at-scale/
    org: Google
    author: J. Dean, L. A. Barroso
    published: 2013
    accessed: 2026-12-02
    kind: paper
    anchors:
      - quote: "Temporary high latency episodes which are unimportant in moderate size systems may come to dominate overall service performance at large scale"
        supports: "rare slow episodes can come to dominate service latency at large scale"
      - quote: "It is challenging to keep the tail of the latency distribution low for interactive services as the size and complexity of the system scales up or as overall utilization increases"
        supports: "tail latency gets harder as system size and complexity scale up or as utilization increases"
---

## Core ideas

- Request time is a sum of stages: DNS, TCP connect, TLS, server think time, transfer. Measure each separately before optimising any.
- Round trips, not bandwidth, dominate small requests. Cost is roughly RTT x number of sequential exchanges (derivation, not a measurement).
- Queues add latency without changing the path. A full buffer on a saturated link is bufferbloat.
- Averages hide the problem; the tail (p99) is what fan-out and users feel.
- You can only buy fewer round trips (reuse, caching, closer servers); you cannot buy a faster speed of light.

## Key mechanisms

| Component | What adds time | Lever |
|---|---|---|
| Propagation | Distance, route | Closer endpoint, CDN |
| Handshakes | TCP + TLS round trips | Connection reuse, newer protocol versions |
| Slow start | Window growth over round trips | Larger initial window [@rfc6928] |
| Queueing | Standing queues in buffers | AQM such as FQ-CoDel [@rfc8290] |
| Loss | Retransmission delay, window cuts | Fix the lossy link; see [congestion control](topic:tcp-congestion-control) |
| Server | Compute, upstream calls | Profile the service, not the network |

## Facts worth remembering

- curl timing variables are cumulative from the start of the transfer: namelookup, connect, appconnect, pretransfer, starttransfer (first byte), total. [@curl-manpage]
- Per-stage cost is therefore a difference: TCP connect = time_connect - time_namelookup (derivation from the cumulative definitions).
- RFC 6928 (Experimental) permits an initial window of up to 10 segments (max 14600 bytes); raising it from 3 to 10 saves up to 4 round trips for transfers over about 4 KB. [@rfc6928]
- RFC 6928's table: 33 segments need 3 round trips with IW10 versus 5 with IW3, assuming infinite bandwidth, no loss and standard delayed ACKs. [@rfc6928]
- FQ-CoDel keeps queue lengths short and reduces head-of-line blocking from bursty traffic, isolating low-rate traffic such as DNS and web. [@rfc8290]
- Tail latency matters more as systems grow; temporary high-latency episodes that are unimportant in moderate-size systems may come to dominate overall service performance at large scale. [@tail-at-scale]

## Common misconceptions

- "More bandwidth fixes slow pages." For short transfers the round-trip count sets the time; bandwidth barely changes it.
- "Average latency is fine, so users are fine." A request that fans out to many backends is as slow as its slowest call (inference). [@tail-at-scale]
- "Ping RTT is the request latency." It excludes DNS, TLS, and server time.
- "Percentiles can be averaged across hosts." Averaging p99s is not p99 of the union (statistical fact; merge histograms instead).

## Practical implications

- Time a failing request with curl write-out before blaming the network.
- Reuse connections; each avoided handshake saves whole round trips.
- Alert on p95/p99, never on the mean alone.
- Under load, latency that rises with throughput suggests queueing, not distance.

## Terminology

- RTT: time for a packet to reach the peer and the reply to return.
- TTFB: time to first byte; curl's time_starttransfer. [@curl-manpage]
- Bufferbloat: excess latency from oversized standing queues.
- Tail latency: high percentiles (p99, p99.9) of the latency distribution.
- AQM: active queue management, dropping or marking early to keep queues short.
