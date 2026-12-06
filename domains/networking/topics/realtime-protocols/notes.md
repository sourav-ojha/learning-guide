---
domain: networking
topic: realtime-protocols
type: notes
title: WebSockets, SSE and gRPC streaming
updated: 2026-12-02
references:
  - id: rfc6455
    title: "RFC 6455: The WebSocket Protocol"
    url: https://www.rfc-editor.org/rfc/rfc6455
    org: IETF
    accessed: 2026-12-02
    section: "1.3 Opening Handshake; 4.1 Client Requirements; 4.2.2 Sending the Server's Opening Handshake; 5.5 Control Frames; 5.5.2 Ping; 5.5.3 Pong"
    kind: spec
    anchors:
      - quote: "an HTTP/1.1 or higher GET request, including a \"Request-URI\""
        supports: "Opening handshake is an HTTP/1.1-or-higher GET"
      - quote: "an endpoint MUST send a Pong frame in response, unless it already received a Close frame"
        supports: "Ping must be answered with Pong"
      - quote: "A Pong frame MAY be sent unsolicited. This serves as a unidirectional heartbeat"
        supports: "Unsolicited Pong is allowed as a one-way heartbeat"
      - quote: "a single port can be used by both HTTP clients talking to that server and WebSocket clients"
        supports: "WebSocket shares the HTTP port"
  - id: grpc-http2
    title: "gRPC over HTTP2"
    url: https://github.com/grpc/grpc/blob/master/doc/PROTOCOL-HTTP2.md
    org: gRPC
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "encoded as 4 byte unsigned integer (big endian)"
        supports: "gRPC message length prefix is 4 bytes big-endian"
  - id: grpc-keepalive
    title: "gRPC Keepalive"
    url: https://github.com/grpc/grpc/blob/master/doc/keepalive.md
    org: gRPC
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "GRPC_ARG_HTTP2_MIN_RECV_PING_INTERVAL_WITHOUT_DATA_MS N/A 300000 (5 minutes)"
        supports: "Server minimum ping interval without data is 5 minutes by default"
      - quote: "GRPC_ARG_HTTP2_MAX_PING_STRIKES N/A 2"
        supports: "Server max ping strikes default 2"
  - id: whatwg-sse
    title: "HTML Standard: Server-sent events"
    url: https://html.spec.whatwg.org/multipage/server-sent-events.html
    org: WHATWG
    accessed: 2026-12-02
    section: "9.2 The EventSource interface (reconnection, parsing, authoring notes)"
    kind: spec
    anchors:
      - quote: "a client can be told to stop reconnecting using the HTTP 204 No Content response code"
        supports: "HTTP 204 stops SSE reconnection"
      - quote: "authors can include a comment line (one starting with a ':' character) every 15 seconds or so"
        supports: "SSE keep-alive hint comment line about every 15 s"
  - id: nginx-websocket
    title: "nginx: WebSocket proxying"
    url: https://nginx.org/en/docs/http/websocket.html
    org: nginx
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "it is not passed from a client to proxied server"
        supports: "Upgrade is hop-by-hop and not passed to the proxied server"
      - quote: "By default, the connection will be closed if the proxied server does not transmit any data within 60 seconds."
        supports: "nginx proxy idle default closes after 60 s without data from the upstream; ping frames fix it"
  - id: aws-alb-attributes
    title: "Elastic Load Balancing: Edit attributes for your Application Load Balancer"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-load-balancer-attributes.html
    org: AWS
    accessed: 2026-12-02
    section: "Connection idle timeout; HTTP client keepalive duration"
    kind: official-docs
    anchors:
      - quote: "The valid range is 1 through 4000 seconds"
        supports: "ALB idle timeout range 1 to 4000 s"
      - quote: "sets the HTTP client keepalive duration value for load balancers to 3600 seconds, or 1 hour"
        supports: "ALB client keepalive duration default 3600 s"
---

## Core ideas

- Three ways to keep a request open: WebSocket (own framed protocol after an HTTP/1.1 upgrade, both directions) [@rfc6455], SSE (a long HTTP response, server to client only) [@whatwg-sse], gRPC streaming (many messages inside an HTTP/2 stream) [@grpc-http2].
- Every hop is a proxy with an idle timer. Long-lived connections fail at the shortest one, and the fix is traffic (heartbeats), not just bigger timeouts.
- A long-lived connection pins state to one backend. Deploys, scaling and failover must close connections deliberately and clients must reconnect.

## Key mechanisms

- **WebSocket upgrade.** Client sends GET (HTTP/1.1 or later) with `Upgrade: websocket`, `Connection: Upgrade`, a random `Sec-WebSocket-Key` and version 13. Server answers `101` with `Sec-WebSocket-Accept` derived from the key [@rfc6455].
- **WebSocket liveness.** Ping must be answered with a Pong; an unsolicited Pong is a legal one-way heartbeat [@rfc6455].
- **SSE.** `text/event-stream`. Lines starting with a colon are ignored; authors can use a comment line about every 15 s as a keep-alive. On drop the browser reconnects after the `retry` time and sends `Last-Event-ID`. HTTP 204 stops reconnection [@whatwg-sse].
- **gRPC.** POST to `/Service/Method`, messages as 1-byte flag + 4-byte length + payload, status in the final trailers (`grpc-status`), deadline in `grpc-timeout` [@grpc-http2].
- **gRPC connection signals.** GOAWAY stops new streams and lets accepted ones finish; PING failure fails calls (client side UNAVAILABLE) [@grpc-http2].

## Facts worth remembering

| Fact | Value |
|---|---|
| nginx proxy idle default | Closes after 60 s without data from the upstream; `proxy_read_timeout` or ping frames fix it [@nginx-websocket] |
| nginx upgrade | `Upgrade` is hop-by-hop; set `Upgrade` and `Connection` headers explicitly [@nginx-websocket] |
| ALB idle timeout | 60 s default, 1 to 4000 s; HTTP/2 PING frames do not reset it [@aws-alb-attributes] |
| ALB client keepalive | 3600 s default; ends with `Connection: close` or GOAWAY [@aws-alb-attributes] |
| SSE keep-alive hint | Comment line about every 15 s [@whatwg-sse] |
| gRPC ping policing | Server allows pings no more often than every 5 min without data by default; beyond 2 strikes it sends GOAWAY `too_many_pings` [@grpc-keepalive] |

## Common misconceptions

- **"WebSocket is a different port or protocol stack."** It starts as an HTTP request on the same port [@rfc6455].
- **"SSE can send a POST body or custom headers."** The specified EventSource API takes a URL and credentials flag only [@whatwg-sse].
- **"HTTP/2 PING keeps an ALB connection alive."** ALB does not support them for idle timeout [@aws-alb-attributes].

## Practical implications

- Set app heartbeat interval well under the lowest idle timeout on the path (nginx 60 s, ALB 60 s defaults).
- Align client keepalive with server ping policy, or expect `too_many_pings` [@grpc-keepalive].
- Plan drain on deploy: GOAWAY for gRPC [@grpc-http2], close frame for WebSocket, jittered client reconnect (practice, not from a source).

## Terminology

| Term | Meaning |
|---|---|
| Upgrade | HTTP/1.1 mechanism switching the connection to another protocol after a 101 |
| GOAWAY | HTTP/2 frame telling the peer to open no new streams on this connection |
| Idle timeout | Time without data after which a proxy closes a connection |
