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
  - id: rfc6928
    title: "RFC 6928: Increasing TCP's Initial Window"
    url: https://www.rfc-editor.org/rfc/rfc6928
    org: IETF
    author: J. Chu, N. Dukkipati, Y. Cheng, M. Mathis
    published: 2013-04
    accessed: 2026-12-03
    section: "1 Introduction; 2 TCP Modification; 5.1 Reducing Latency"
    kind: spec
  - id: rfc8290
    title: "RFC 8290: The Flow Queue CoDel Packet Scheduler and Active Queue Management Algorithm"
    url: https://www.rfc-editor.org/rfc/rfc8290
    org: IETF
    author: T. Hoeiland-Joergensen, P. McKenney, D. Taht, J. Gettys, E. Dumazet
    published: 2018-01
    accessed: 2026-12-03
    section: "Abstract; 1 Introduction; 2 CoDel"
    kind: spec
  - id: tail-at-scale
    title: "The Tail at Scale"
    url: https://research.google/pubs/the-tail-at-scale/
    org: Google
    author: J. Dean, L. A. Barroso
    published: 2013
    accessed: 2026-12-02
    kind: paper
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
- FQ-CoDel keeps queues short and separates flows so small flows (DNS, web) are not stuck behind bulk transfers. [@rfc8290]
- Tail latency matters more as systems grow; rare slow episodes can dominate overall service latency. [@tail-at-scale]

## Common misconceptions

- "More bandwidth fixes slow pages." For short transfers the round-trip count sets the time; bandwidth barely changes it.
- "Average latency is fine, so users are fine." A request that fans out to many backends is as slow as its slowest call. [@tail-at-scale]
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
