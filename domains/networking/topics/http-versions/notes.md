---
domain: networking
topic: http-versions
type: notes
title: HTTP/1.1, HTTP/2 and HTTP/3 on the wire
updated: 2026-12-08
references:
  - id: rfc9112
    title: "RFC 9112: HTTP/1.1"
    url: https://www.rfc-editor.org/rfc/rfc9112
    org: IETF
    accessed: 2026-12-02
    section: "9.3 Persistence; 9.3.2 Pipelining; 9.4 Concurrency; 9.6 Tear-down"
    kind: spec
    anchors:
      - quote: "http/1.1 defaults to the use of \"persistent connections\", allowing multiple requests and responses to be carried over a single connection"
        supports: "HTTP/1.1 connections are persistent by default"
      - quote: "it MUST send the corresponding responses in the same order that the requests were received"
        supports: "Pipelining exists in the spec but responses must come back in order"
      - quote: "the \"close\" connection option is defined as a signal that the sender will close this connection after completion of the response"
        supports: "Connection: close signals the sender will close the connection after the response"
  - id: rfc9113
    title: "RFC 9113: HTTP/2"
    url: https://www.rfc-editor.org/rfc/rfc9113
    org: IETF
    accessed: 2026-12-02
    section: "1 Introduction; 3 Starting HTTP/2; 4.3 Field Section Compression and Decompression; 5.2 Flow Control; 6.5.2 Defined Settings"
    kind: spec
    anchors:
      - quote: "the initial value for the flow-control window is 65,535 octets for both new streams and the overall connection"
        supports: "initial flow-control window is 65,535 octets for each stream and the connection"
      - quote: "of the frames specified in this document, only data frames are subject to flow control"
        supports: "flow control applies only to DATA frames"
      - quote: "initially, there is no limit to this value. it is recommended that this value be no smaller than 100"
        supports: "SETTINGS_MAX_CONCURRENT_STREAMS initially unlimited; recommended no lower than 100"
      - quote: "the dynamic table size for the HPACK decoder and encoder at both endpoints starts at 4,096 bytes"
        supports: "HPACK dynamic table starts at 4,096 bytes"
  - id: rfc9114
    title: "RFC 9114: HTTP/3"
    url: https://www.rfc-editor.org/rfc/rfc9114
    org: IETF
    accessed: 2026-12-02
    section: "3.1 Discovering an HTTP/3 Endpoint; 3.3 Connection Reuse; 4.2 HTTP Fields; 5.2 Connection Shutdown; 6.1 Bidirectional Streams"
    kind: spec
    anchors:
      - quote: "at least 100 request streams should be permitted at a time"
        supports: "servers should permit at least 100 request streams"
      - quote: "clients should not open more than one http/3 connection to a given ip address and udp port"
        supports: "clients should not open more than one HTTP/3 connection per IP and UDP port"
      - quote: "clients should attempt to use tcp-based versions of http in this case"
        supports: "clients should fall back to TCP-based versions when UDP is blocked"
      - quote: "the terminating endpoint should first send a goaway frame"
        supports: "an endpoint should send GOAWAY before closing an HTTP/3 connection"
      - quote: "a server is not able to push until after the client sends a max_ push_ id frame"
        supports: "server cannot push until client sends MAX_PUSH_ID"
---

## Core ideas

- HTTP semantics (methods, headers, status) are the same across versions; what changes is how messages are framed and mapped onto connections.
- HTTP/1.1: pipelining exists in the spec, but responses must come back in order [@rfc9112]. Inference: because pipelining is rarely used, in practice one request is in flight per connection at a time, so browsers and clients open several connections to get parallelism.
- HTTP/2: many concurrent streams on one TCP connection, binary frames, header compression. TCP loss still stalls every stream [@rfc9113].
- HTTP/3: the same idea over [QUIC](topic:quic); each request is its own QUIC stream, so loss on one stream does not stall the others [@rfc9114].
- The version is negotiated per connection (ALPN, or Alt-Svc for HTTP/3), and if QUIC cannot be established (for example UDP is blocked), clients should attempt TCP-based versions [@rfc9114].

## Key mechanisms

| | HTTP/1.1 | HTTP/2 | HTTP/3 |
|---|---|---|---|
| Transport | TCP | TCP (+TLS, ALPN `h2`) | QUIC over UDP (ALPN `h3`) |
| Parallelism | multiple connections | streams in one connection | streams in one connection |
| Header compression | none | HPACK | QPACK |
| HOL blocking | per connection (in-order responses) | at TCP level | per stream only |

- HTTP/2 flow control is per stream and per connection, and only DATA frames are controlled [@rfc9113].
- Alt-Svc lets an origin advertise HTTP/3 on a response; the client may then try QUIC and use it if it works [@rfc9114].

## Facts worth remembering

- HTTP/1.1 connections are persistent by default; `Connection: close` ends persistence [@rfc9112].
- HTTP/2 initial flow-control window: 65,535 octets, for each stream and the connection [@rfc9113].
- HTTP/2 default max frame size 16,384 octets; recommended `SETTINGS_MAX_CONCURRENT_STREAMS` no lower than 100 [@rfc9113].
- HPACK dynamic table starts at 4,096 bytes [@rfc9113].
- HTTP/3 servers SHOULD allow at least 100 concurrent request streams; clients SHOULD NOT open more than one HTTP/3 connection to the same IP and UDP port [@rfc9114].
- Closing an HTTP/3 connection: the endpoint should first send a GOAWAY frame, which tells the peer the range of requests or pushes that were or might be processed; those at or above the identifier are rejected by the sender (a server sends a stream ID, a client a push ID) [@rfc9114].
- HTTP/3 server push: a server is not able to push until the client sends a MAX_PUSH_ID frame [@rfc9114].

## Common misconceptions

- "HTTP/2 removes head-of-line blocking": it removes it at the HTTP layer only; the spec says TCP head-of-line blocking is not addressed [@rfc9113].
- "HTTP/3 is just HTTP/2 over UDP": it has its own stream mapping and QPACK, because HPACK relies on in-order delivery [@rfc9114].
- "HTTP/2 needs TLS": the spec defines cleartext use, but a client requesting an `https` URI uses TLS with the ALPN extension [@rfc9113].

## Practical implications

- Domain sharding and sprite bundling were HTTP/1.1 workarounds; with HTTP/2 many small requests on one connection are cheap (practice, derived).
- Load balancers translating between versions (h2 at the edge, h1.1 to origin) change connection counts at the origin.
- Keep a TCP fallback; the spec says connectivity problems such as blocked UDP can prevent QUIC, and clients should attempt TCP-based versions [@rfc9114].
- Raise per-stream windows for high bandwidth-delay paths (derived: window / RTT caps per-stream throughput).

## Terminology

- ALPN: TLS extension that selects the application protocol (`h2`, `h3`) during the handshake.
- Alt-Svc: header advertising an alternative endpoint or protocol for an origin.
- HPACK / QPACK: HTTP/2 and HTTP/3 header compression.
- Stream: independent request/response sequence multiplexed on a connection.
