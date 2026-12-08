---
domain: networking
topic: http-versions
type: guide
title: HTTP/1.1, HTTP/2 and HTTP/3 on the wire
updated: 2026-12-07
references:
  - id: rfc9112
    title: "RFC 9112: HTTP/1.1"
    url: https://www.rfc-editor.org/rfc/rfc9112
    org: IETF
    accessed: 2026-12-07
    section: "9.3 Persistence; 9.3.2 Pipelining; 9.4 Concurrency"
    kind: spec
    anchors:
      - quote: "a user agent should not pipeline requests after a non-idempotent method, until the final response status code for that method has been received"
        supports: "client should not pipeline after a non-idempotent method until its response arrives"
      - quote: "unless the user agent has a means to detect and recover from partial failure conditions involving the pipelined sequence"
        supports: "the pipelining restriction has an exception for clients that can detect and recover from partial failure"
      - quote: "HTTP/1.1 defaults to the use of \"persistent connections\", allowing multiple requests and responses to be carried over a single connection."
        supports: "Connections are persistent by default in HTTP/1.1"
      - quote: "it MUST send the corresponding responses in the same order that the requests were received"
        supports: "a server must send pipelined responses in request order"
  - id: rfc9113
    title: "RFC 9113: HTTP/2"
    url: https://www.rfc-editor.org/rfc/rfc9113
    org: IETF
    accessed: 2026-12-02
    section: "1 Introduction; 3 Starting HTTP/2; 4.3 Field Compression; 5.2 Flow Control; 6.5.2 Defined Settings"
    kind: spec
    anchors:
      - quote: "the initial value for the flow-control window is 65,535 octets for both new streams and the overall connection"
        supports: "initial flow-control window is 65,535 octets for each stream and the connection"
      - quote: "initially, there is no limit to this value. it is recommended that this value be no smaller than 100"
        supports: "SETTINGS_MAX_CONCURRENT_STREAMS initially unlimited; recommended no lower than 100"
      - quote: "note, however, that tcp head-of-line blocking is not addressed by this protocol"
        supports: "TCP head-of-line blocking is not addressed by HTTP/2"
      - quote: "HTTP/2 connections over TLS MUST use protocol negotiation in TLS"
        supports: "Over TLS, HTTP/2 uses ALPN identifier and connections MUST use protocol negotiation in TLS"
      - quote: "HTTP/2 over TLS uses the \"h2\" protocol identifier."
        supports: "HTTP/2 over TLS uses the h2 ALPN identifier"
  - id: rfc9114
    title: "RFC 9114: HTTP/3"
    url: https://www.rfc-editor.org/rfc/rfc9114
    org: IETF
    accessed: 2026-12-07
    section: "3.1 Discovering an HTTP/3 Endpoint; 3.3 Connection Reuse; 4.2 HTTP Fields; 6.1 Bidirectional Streams"
    kind: spec
    anchors:
      - quote: "streams are independent of each other, so one stream that is blocked or suffers packet loss does not prevent progress on other streams"
        supports: "loss on one QUIC stream does not stall other streams"
      - quote: "at least 100 request streams should be permitted at a time"
        supports: "servers should permit at least 100 request streams"
      - quote: "clients should attempt to use tcp-based versions of http in this case"
        supports: "clients should fall back to TCP-based versions when UDP is blocked"
      - quote: "any message containing connection- specific fields must be treated as malformed"
        supports: "HTTP/3 forbids connection-specific fields"
      - quote: "at least 100 request streams SHOULD be permitted at a"
        supports: "HTTP/3 servers SHOULD permit at least 100 request streams"
      - quote: "a client MAY attempt to establish a QUIC connection to the indicated host and"
        supports: "on an Alt-Svc record for HTTP/3 the client MAY attempt a QUIC connection"
---

## Why it matters

The same `GET` costs different numbers of connections, round trips and stalls depending on the version in use. That explains why a page is fast on fibre and slow on lossy mobile, why a proxy reports thousands of idle connections, and why upgrading the edge to HTTP/2 can raise origin load rather than lower it.

## The 80/20

- **HTTP/1.1 serialises per connection.** Responses return in request order, so a slow response blocks the ones behind it; clients open several connections instead [@rfc9112].
- **HTTP/2 multiplexes streams on one TCP connection.** Parallelism is cheap, but one lost TCP segment pauses all streams, because TCP head-of-line blocking is explicitly not addressed [@rfc9113].
- **HTTP/3 puts each request on its own QUIC stream.** Loss on one stream does not stall others [@rfc9114].
- **Versions are negotiated, not configured by the client.** ALPN picks `h2` or `http/1.1` in the TLS handshake; Alt-Svc advertises `h3` [@rfc9113][@rfc9114].
- **Flow-control windows and stream limits are the HTTP/2 knobs that bite** in production.

Defer: HPACK/QPACK table mechanics, stream prioritisation, server push, QUIC internals (see [QUIC](topic:quic)).

## How it works

### HTTP/1.1: one exchange at a time

Connections are persistent by default, so a connection is reused for successive requests until `Connection: close` [@rfc9112]. Pipelining lets a client send several requests without waiting, but the server MUST answer in order, and a client should not pipeline after a non-idempotent method until its response arrives, unless it can detect and recover from partial failure [@rfc9112]. Because a slow response delays everything queued behind it, the spec notes that clients use multiple connections, each of which costs the server resources [@rfc9112]. Inference: N parallel fetches then need N TCP (and TLS) handshakes.

### HTTP/2: streams, frames, flow control

Messages are split into binary frames tagged with a stream id; many streams interleave on one connection. Key operational values from the spec [@rfc9113]:

| Setting | Value |
|---|---|
| Initial flow-control window (stream and connection) | 65,535 octets |
| Default max frame size | 16,384 octets |
| `SETTINGS_MAX_CONCURRENT_STREAMS` | initially unlimited; recommended not below 100 |
| HPACK dynamic table | 4,096 bytes initially |

Flow control applies only to DATA frames and is credit-based: the receiver grants more with WINDOW_UPDATE [@rfc9113]. A 65,535-octet window per round trip caps a stream's throughput at roughly window divided by RTT: at 100 ms that is about 655 KB/s per stream unless windows are raised (derivation, not from the spec). Servers and proxies commonly raise the window; check your implementation's setting.

HPACK compresses repeated header fields using a connection-wide dynamic table, which is why headers cost little after the first request [@rfc9113]. The table is state both ends must keep, so one connection per client matters for it.

Because everything shares one TCP byte stream, a lost segment delays delivery of all streams until retransmission; the RFC says outright that this is not addressed [@rfc9113].

### HTTP/3: streams provided by the transport

Each request/response uses one client-initiated bidirectional QUIC stream, and a client sends one request per stream [@rfc9114]. Reliability is per stream, so loss affects only the streams whose data was in the lost packet. QPACK replaces HPACK since HPACK depends on in-order delivery [@rfc9114]. HTTP/3 forbids connection-specific fields such as `Connection` [@rfc9114]; a proxy that forwards them verbatim from HTTP/1.1 is wrong. Servers SHOULD permit at least 100 concurrent request streams [@rfc9114].

### Negotiation

```
client                                   server
  | TCP + TLS ClientHello, ALPN: h2,http/1.1 |
  |----------------------------------------->|
  | ServerHello, ALPN selected: h2           |
  |<-----------------------------------------|
  | GET /   ... response includes:           |
  |   Alt-Svc: h3=":443"                     |
  | later: QUIC attempt, ALPN h3, UDP/443    |
```

Over TLS, HTTP/2 uses ALPN identifier `h2` and connections MUST use protocol negotiation in TLS [@rfc9113]. HTTP/3 is selected with ALPN `h3`; an origin advertises it via Alt-Svc and the client MAY try it and use it on success [@rfc9114]. If UDP is blocked, clients SHOULD fall back to TCP-based versions [@rfc9114]. First visits therefore usually happen over TCP; later ones may use HTTP/3 (inference from the Alt-Svc mechanism; clients may use other discovery).

## Practical examples

Check what a server negotiates (output shape illustrative; use your own host):

```bash
curl -sI --http2 -o /dev/null -w '%{http_version}\n' https://example.com
# 2
curl -sI https://example.com | grep -i '^alt-svc'
# alt-svc: h3=":443"; ma=86400     (illustrative)
curl --http3 -sI https://example.com   # requires a curl build with HTTP/3
```

Edge/origin pattern: terminate h2/h3 at a CDN or load balancer and speak HTTP/1.1 to origin. The origin then sees one connection per concurrent in-flight request instead of one per client, so size origin connection pools for peak concurrency, not client count (derived).

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| HTTP/2 slow only on lossy links | TCP head-of-line blocking stalls all streams | compare with `--http3`; packet capture shows retransmits |
| Large downloads capped well below link rate | small stream/connection window over high RTT | window vs RTT calculation; server settings |
| Requests queue though connection is idle | peer's concurrent stream limit reached | see `SETTINGS_MAX_CONCURRENT_STREAMS` advertised |
| HTTP/3 never used | UDP blocked, or no Alt-Svc seen | no QUIC packets in capture; header absent |
| Malformed upstream errors after h3 to h1 proxying | connection-specific headers forwarded | compare headers at each hop [@rfc9114] |

## Trade-offs

- **Enable h2 at the edge:** big win for many-resource pages; costs per-connection state and exposes TCP loss coupling.
- **Enable h3 alongside h2:** helps lossy/mobile paths; costs UDP firewall work and less mature tooling. Keep h2 as fallback [@rfc9114].
- **h2 to origin:** fewer connections and handshakes than h1.1, but only worthwhile if the origin server and its load balancer handle it well; h1.1 with keep-alive is simpler to debug.
- **Large windows:** better throughput, more buffer memory per connection.

## Troubleshooting

1. `curl -v` and read the negotiated ALPN and `HTTP/x` line.
2. Compare versions explicitly (`--http1.1`, `--http2`, `--http3`) to isolate version-specific behaviour.
3. Check `Alt-Svc` presence and that UDP/443 is reachable.
4. Look at the peer's SETTINGS (browser devtools protocol column, or `curl -v` output) for stream limits.
5. If throughput is low, compute window / RTT before blaming the network.

## Related topics

- [HTTP](topic:http): semantics shared by all versions.
- [TLS](topic:tls): ALPN lives in its handshake.
- [QUIC](topic:quic): the transport under HTTP/3.
- [Load balancing](topic:load-balancing): version translation between edge and origin.
- Defer: prioritisation, push, HPACK internals.
