---
domain: networking
topic: latency-performance
type: guide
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

## Why it matters

"The network is slow" is the least useful diagnosis in production. A page load or API call is a pipeline of stages, and only some of them are network. This guide teaches you to split the time, count round trips, recognise queueing, and read percentiles, so you know which fix applies.

## The 80/20

- Latency is a sum of stages. Time them separately; the biggest stage is your target.
- For small payloads, time is RTT times sequential round trips. Fewer round trips beat more bandwidth.
- Queues create latency under load. If latency climbs only when the link is busy, suspect a standing queue (bufferbloat).
- Report p50, p95 and p99. The mean hides what fan-out amplifies.
- Fix distance with placement (CDN, regions), fix handshakes with reuse, fix queues with AQM or rate shaping.

Defer: loss-based throughput models, BBR internals, QUIC loss recovery. See [congestion control](topic:tcp-congestion-control).

## How it works

### Decomposing a request

curl exposes cumulative timers from the start of the transfer: DNS finished, TCP connected, TLS finished, first byte, total. [@curl-manpage] Subtract adjacent ones to get stage durations (derivation).

```
start --DNS--> namelookup --TCP--> connect --TLS--> appconnect
      --request+server--> starttransfer --body--> total
```

```
curl -so /dev/null https://example.com/ -w  'dns %{time_namelookup} tcp %{time_connect} tls %{time_appconnect} ttfb %{time_starttransfer} total %{time_total}\n'
```

The output is one line of cumulative seconds; the values are yours to measure.

Stages: DNS cost is [DNS](topic:dns); TCP and TLS costs are [TCP](topic:tcp) and [TLS](topic:tls); the gap between appconnect and starttransfer is one RTT plus server time. On a reused connection the first three are zero.

### Round trips are the unit

Each sequential exchange costs about one RTT. A new HTTPS request pays DNS, a TCP handshake, TLS handshake round trips, then request-response (the exact TLS count depends on version; see [TLS](topic:tls)). Worked example, all values assumed: RTT 80 ms, TCP 1 RTT, TLS 1 RTT, request 1 RTT gives 3 x 80 = 240 ms before DNS, server time or body (derivation). Same request on a warm connection: 80 ms.

### Slow start and transfer size

A new connection cannot send a large body at once. With the initial window of up to 10 segments, RFC 6928's table gives 33 segments as 3 round trips instead of the 5 needed with an initial window of 3, assuming infinite bandwidth, no loss and standard delayed ACKs. [@rfc6928] So a response that is a few dozen kilobytes still costs several RTTs on a fresh connection, regardless of line rate. Initial-window size is a sender setting; the RFC makes the increase optional. [@rfc6928]

### Bandwidth versus latency

Throughput is how much per second; latency is how long for one piece. A 1 Gbit/s link with 200 ms RTT still needs 200 ms to answer one small request. Bulk transfers care about bandwidth (and window versus RTT, covered in congestion control); interactive calls care about round trips.

### Queueing and bufferbloat

When a link saturates, packets wait in a buffer. Oversized buffers let that standing queue grow, adding delay to every flow sharing it. FQ-CoDel is an AQM plus flow scheduler that keeps queues short and prevents bulk flows from blocking small ones like DNS and web requests. [@rfc8290] Signature: idle ping to the gateway is low; ping during an upload jumps by hundreds of ms (typical symptom pattern, check on your link).

### Loss

Loss costs a retransmission delay and usually shrinks the sending window, so a lossy path lowers throughput and raises tail latency even when mean RTT looks fine. Quantifying this belongs to [congestion control](topic:tcp-congestion-control).

### Percentiles and the tail

Report percentiles of per-request latency, not averages. At scale, rare slow events dominate: a request that waits on many backends is only as fast as its slowest, so a 1-in-100 slowness per backend becomes common per request (derivation, assuming independent backends: 1 - 0.99^100 is about 63 percent). Do not average percentiles across hosts; merge histograms.

## Practical examples

Compare cold and warm:

```
curl -so /dev/null -w '%{time_connect} %{time_starttransfer}\n' URL URL
```

Passing the URL twice makes curl reuse the connection within one invocation; the second line's connect time should be 0 (shape only; run it to see values).

Distinguish server from network: if time_starttransfer minus time_appconnect is large but ping RTT is small, the server is thinking.

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Slow only on first request | Handshakes | Compare cold and warm curl timers [@curl-manpage] |
| Slow only during uploads/backups | Bufferbloat | Ping the gateway under load |
| p50 fine, p99 bad | Retransmits, GC, queueing, fan-out [@tail-at-scale] | Percentile histograms per hop |
| Slow far from region | Propagation | Compare RTT by region |
| Large TTFB, small RTT | Server time | starttransfer minus appconnect |

## Trade-offs

- Closer servers (CDN, multi-region): lower RTT, higher cost and consistency complexity.
- Connection reuse: fewer handshakes, but idle-timeout resets; see [connection management](topic:connection-management).
- Retries to cut the tail: help slow outliers, add load; see [timeouts and retries](topic:timeouts-retries).
- AQM/shaping: cuts latency under load, may cap peak throughput slightly.

## Troubleshooting

1. Reproduce with curl write-out from the affected vantage point; record each stage.
2. Biggest stage decides the branch: DNS (resolver), connect (path, loss), TLS (handshake round trips), TTFB (server).
3. Compare to ping/traceroute RTT to separate path from server.
4. If it varies by load, test for queueing (ping under load).
5. If it is tail only, check percentiles per hop and retransmissions; see [troubleshooting method](topic:troubleshooting-method).

## Related topics

- [HTTP versions](topic:http-versions): fewer connections and handshakes.
- [Congestion control](topic:tcp-congestion-control): window, loss, BBR (defer).
- [CDN](topic:cdn): reduces distance.
- [Timeouts and retries](topic:timeouts-retries): tail behaviour.
