---
domain: networking
topic: realtime-protocols
type: guide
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
      - quote: "the |Sec-WebSocket-Accept| contains a value other than the base64-encoded SHA-1 of the concatenation"
        supports: "Client MUST fail the connection if Sec-WebSocket-Accept is not the value derived from the key"
      - quote: "Upon receipt of a Ping frame, an endpoint MUST send a Pong frame in response, unless it already received a Close frame."
        supports: "Ping must be answered with a Pong unless a Close frame was already received"
      - quote: "the server MUST abort the WebSocket handshake described in this section and instead send an appropriate HTTP error code (such as 426 Upgrade Required)"
        supports: "For an unsupported version the server must abort the handshake with an HTTP error such as 426 Upgrade Required"
      - quote: "All control frames MUST have a payload length of 125 bytes or less"
        supports: "Control frames are limited to 125 bytes"
  - id: grpc-http2
    title: "gRPC over HTTP2"
    url: https://github.com/grpc/grpc/blob/master/doc/PROTOCOL-HTTP2.md
    org: gRPC
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "Clients should consider any stream initiated after the last successfully accepted stream as UNAVAILABLE and retry the call elsewhere."
        supports: "After GOAWAY, clients should treat later streams as UNAVAILABLE and retry elsewhere"
  - id: grpc-keepalive
    title: "gRPC Keepalive"
    url: https://github.com/grpc/grpc/blob/master/doc/keepalive.md
    org: gRPC
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "GRPC_ARG_KEEPALIVE_TIME_MS INT_MAX (disabled) 7200000 (2 hours)"
        supports: "Client keepalive disabled by default, server default 2 hours"
  - id: whatwg-sse
    title: "HTML Standard: Server-sent events"
    url: https://html.spec.whatwg.org/multipage/server-sent-events.html
    org: WHATWG
    accessed: 2026-12-02
    section: "9.2 The EventSource interface (reconnection, parsing, authoring notes)"
    kind: spec
    anchors:
      - quote: "authors can include a comment line (one starting with a ':' character) every 15 seconds or so"
        supports: "Comment line about every 15 s as SSE keep-alive against legacy proxies"
  - id: nginx-websocket
    title: "nginx: WebSocket proxying"
    url: https://nginx.org/en/docs/http/websocket.html
    org: nginx
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "the connection will be closed if the proxied server does not transmit any data within 60 seconds"
        supports: "nginx closes after 60 s of upstream silence by default"
  - id: aws-alb-attributes
    title: "Elastic Load Balancing: Edit attributes for your Application Load Balancer"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-load-balancer-attributes.html
    org: AWS
    accessed: 2026-12-02
    section: "Connection idle timeout; HTTP client keepalive duration"
    kind: official-docs
    anchors:
      - quote: "By default, Elastic Load Balancing sets the idle timeout value for your load balancer to 60 seconds."
        supports: "ALB idle timeout default 60 s"
      - quote: "Application Load Balancers do not support HTTP/2 PING frames. These do not reset the connection idle timeout."
        supports: "HTTP/2 PING frames do not reset the ALB idle timeout"
---

## Why it matters

Request/response HTTP assumes a connection is short. Chat, dashboards, notifications and streaming RPCs keep one open for minutes or days, and everything between client and server was built with timeouts that assume otherwise. Most production incidents here are not protocol bugs but a 60-second timer somewhere in the path, or a deploy that drops every connection at once.

## The 80/20

- Pick by direction and client: SSE for server-to-client text over plain HTTP; WebSocket for bidirectional browser traffic; gRPC streaming for service-to-service with schemas.
- Each hop has an idle timer; a heartbeat shorter than the smallest timer keeps the connection open.
- Connections are sticky state: on deploy you must drain, and clients must reconnect with backoff and resume.
- Proxies must be told to pass an upgrade, and gRPC needs HTTP/2 end to end including trailers.

Defer: WebSocket extensions and masking details, HTTP/2 flow-control tuning, WebTransport.

## How it works

### Comparison

| | WebSocket | SSE | gRPC streaming |
|---|---|---|---|
| Direction | both | server to client | client, server or both |
| Transport | upgraded HTTP/1.1 connection | ordinary HTTP response | HTTP/2 stream |
| Framing | WebSocket frames | text lines | length-prefixed messages |
| Resume | none built in | `Last-Event-ID` | none; application level |

### WebSocket

The client sends a GET with `Upgrade: websocket`, `Connection: Upgrade`, a fresh random `Sec-WebSocket-Key` and `Sec-WebSocket-Version: 13`; the server replies `101 Switching Protocols` with a `Sec-WebSocket-Accept` computed from the key, and the client fails the connection if anything differs [@rfc6455]. After that the TCP connection carries WebSocket frames. For an unsupported version the server must abort the handshake with an HTTP error such as `426` [@rfc6455]. A Ping must be answered with a Pong containing the same data, unless a Close frame was already received, and an unsolicited Pong is allowed as a one-way heartbeat [@rfc6455]. Control frames are limited to 125 bytes [@rfc6455].

### SSE

An ordinary GET answered with `text/event-stream`. Lines beginning with a colon are ignored, which makes them a keep-alive; the authoring notes say authors can include one about every 15 seconds to protect against legacy proxies that drop connections after a short timeout [@whatwg-sse]. If the connection drops the browser waits the reconnection time (settable with `retry`), then reconnects with `Last-Event-ID` if an id was seen; a 204 tells it to stop [@whatwg-sse]. The specified constructor takes only a URL and a `withCredentials` option, so it offers no way to set headers or use POST (inference from the interface) [@whatwg-sse]. The spec also warns that clients with a per-server connection limit might run into trouble when several pages each hold an EventSource to the same domain [@whatwg-sse]; HTTP/2 multiplexing is the usual escape (inference, not stated there).

### gRPC streaming

A call is a POST to `/Service/Method`. A message is a 1-byte compressed flag, a 4-byte big-endian length and the payload; DATA frame boundaries do not align with messages [@grpc-http2]. The server sends headers (`:status 200`), zero or more messages, then trailers with `grpc-status` [@grpc-http2]. Deadlines travel in `grpc-timeout` [@grpc-http2]. Clients send `te: trailers` so incompatible proxies can be detected [@grpc-http2].

### The proxy path

```
client -- LB (idle 60s) -- nginx (read 60s) -- app
```

nginx treats `Upgrade` as hop-by-hop and drops it unless you set it; it opens a tunnel when the upstream answers 101, and closes after 60 s of upstream silence by default [@nginx-websocket]. ALB idle timeout defaults to 60 s, range 1 to 4000, and HTTP/2 PING frames do not reset it [@aws-alb-attributes]. So gRPC keepalive pings alone do not hold an idle stream open through an ALB; send real data (inference from those two statements; verify against your own setup).

### Keepalive and draining

gRPC client keepalive is off by default, server default 2 hours, ack timeout 20 s; a server that sees pings more often than its minimum (5 min default without data) counts strikes and after 2 sends GOAWAY `too_many_pings` [@grpc-keepalive]. GOAWAY is also the graceful-drain signal: no new streams, accepted ones may finish, and clients should treat later streams as UNAVAILABLE and retry them elsewhere [@grpc-http2]. ALB bounds client connection age with a keepalive duration (3600 s default) and ends with `Connection: close` or GOAWAY [@aws-alb-attributes].

## Practical examples

nginx for WebSocket with an hour of tolerated silence [@nginx-websocket]:

```nginx
location /chat/ {
    proxy_pass http://backend;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_read_timeout 3600s;
}
```

Worked heartbeat choice (derivation): path minimum idle is 60 s, so ping every 20 s tolerates two lost heartbeats before the timer would fire.

Probe the handshake (output shape only, example host):

```bash
curl -i -N -H 'Connection: Upgrade' -H 'Upgrade: websocket' \
  -H 'Sec-WebSocket-Version: 13' -H 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==' \
  https://ws.example.test/chat
# expect: HTTP/1.1 101 Switching Protocols, Upgrade: websocket, Sec-WebSocket-Accept
```

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Connection drops at exactly 60 s | Idle timer (nginx, ALB) [@nginx-websocket] [@aws-alb-attributes] | Same elapsed time every time; send traffic and it disappears |
| Handshake returns 200 or 400, not 101 | Proxy stripped `Upgrade` or `Connection` [@nginx-websocket] | curl the backend directly vs through the proxy |
| gRPC `UNAVAILABLE` after idle | Ping unanswered or GOAWAY [@grpc-http2] | Client logs, GOAWAY debug data |
| GOAWAY `too_many_pings` | Client pings faster than server policy [@grpc-keepalive] | Compare client keepalive time to server minimum |
| Reconnect storm after deploy | All clients drop simultaneously | Connection count spike on new instances |
| SSE stops with several tabs open | Per-server connection limit [@whatwg-sse] | Network tab shows pending requests |

## Trade-offs

- **SSE vs WebSocket.** SSE gets reconnect and event IDs for free and works through ordinary HTTP infrastructure, but is one-way and text only; WebSocket is bidirectional but you own reconnection and resume.
- **Long timeouts vs heartbeats.** Large idle timeouts keep dead peers around; heartbeats detect them but cost traffic.
- **Short connection age vs churn.** Limiting connection lifetime speeds failover and rebalancing (the ALB docs make this point for zonal shift [@aws-alb-attributes]) at the cost of reconnects.

## Troubleshooting

1. Note the elapsed time at failure; match it to a timer in the path.
2. Compare the handshake directly against the app and through each hop.
3. Check which side closed: close frame or GOAWAY from the app, or a bare TCP reset from a proxy.
4. For gRPC, read the GOAWAY debug data and align keepalive settings [@grpc-keepalive].
5. After fixing, deploy with a drain and watch reconnects.

## Related topics

- [HTTP versions](topic:http-versions): upgrade, HTTP/2 streams, GOAWAY.
- [Proxies](topic:proxies): hop-by-hop headers and timeouts.
- [Connection management](topic:connection-management) and [Load balancing](topic:load-balancing): draining and rebalancing.

Defer: WebSocket subprotocols and extensions, gRPC flow control.
