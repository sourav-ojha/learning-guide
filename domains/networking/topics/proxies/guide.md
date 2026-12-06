---
domain: networking
topic: proxies
type: guide
title: Forward and reverse proxies
updated: 2026-12-02
references:
  - id: rfc9110
    title: "RFC 9110: HTTP Semantics"
    url: https://www.rfc-editor.org/rfc/rfc9110
    org: IETF
    author: R. Fielding et al.
    published: 2022-06
    accessed: 2026-12-02
    section: "3.7 Intermediaries; 9.3.6 CONNECT; 15.6.3 502 Bad Gateway; 15.6.4 503 Service Unavailable; 15.6.5 504 Gateway Timeout"
    kind: spec
    anchors:
      - quote: "switch the connection to tunnel mode"
        supports: "2xx response to CONNECT switches the connection to tunnel mode"
      - quote: "did not receive a timely response from an upstream server"
        supports: "504 means the gateway or proxy got no timely upstream response"
      - quote: "while acting as a gateway or proxy, received an invalid response from an inbound server it accessed"
        supports: "502 is defined as sent by a gateway or proxy that got an invalid upstream response"
      - quote: "the server is currently unable to handle the request due to a temporary overload or scheduled maintenance"
        supports: "503 is defined for any server, not only an intermediary"
  - id: rfc7239
    title: "RFC 7239: Forwarded HTTP Extension"
    url: https://www.rfc-editor.org/rfc/rfc7239
    org: IETF
    author: A. Petersson, M. Nilsson
    published: 2014-06
    accessed: 2026-12-02
    section: "4 Forwarded HTTP Header Field; 8.1 Header Validity and Integrity"
    kind: spec
    anchors:
      - quote: "field should be turned off by default"
        supports: "Forwarded header recommended to be off by default"
      - quote: "this header field should be turned off by default"
        supports: "RFC 7239 can carry address and protocol; the RFC says it is optional and recommends it off by default"
  - id: proxy-protocol
    title: "The PROXY protocol, versions 1 and 2"
    url: https://www.haproxy.org/download/1.8/doc/proxy-protocol.txt
    org: HAProxy Technologies
    author: Willy Tarreau
    published: 2020-03-05
    accessed: 2026-12-02
    section: "Security considerations; 2.1 Human-readable header format (Version 1)"
    kind: official-docs
    anchors:
      - quote: "MUST be configured to only receive the protocol described in this specification and MUST not try to guess whether the protocol header is present"
        supports: "PROXY protocol receiver must be configured to expect the header and must not guess"
      - quote: "SHOULD ensure proper access filtering so that only trusted proxies are allowed"
        supports: "Accept PROXY protocol only from trusted proxies"
---

## Why it matters

Almost every production request crosses a proxy: a load balancer, CDN, ingress or sidecar. Proxies explain why the app sees the wrong client IP, why a 502 appears with nothing in the app logs, and why connection behaviour differs between hops.

## The 80/20

1. Each hop is a separate connection; timeouts, TLS and keep-alive are per hop. [@rfc9110]
2. Forward proxy = client's choice; reverse proxy/gateway = server side's choice. [@rfc9110]
3. L4 relays bytes; L7 understands HTTP and can route, rewrite and generate errors.
4. 502 and 504 are by definition sent by a gateway or proxy about its upstream; a 503 can come from the proxy or the origin, so check which. [@rfc9110]
5. Client identity is a claim by a hop. Trust it only from hops you control. [@rfc7239]

Defer: caching rules, HTTP/2 multiplexing to upstreams, transparent interception, WebSocket upgrade.

## How it works

### Roles

A proxy receives requests for absolute URIs and satisfies them on the client's behalf; a gateway looks like an origin server to its clients and forwards inward. [@rfc9110] With `CONNECT host:port`, the proxy opens a tunnel and then forwards bytes blindly; any 2xx switches to tunnel mode. [@rfc9110]

```
 client ==conn1== proxy A ==conn2== proxy B ==conn3== origin
```

Message options may apply to one hop, to the ends, or to all hops. [@rfc9110]

### Preserving client identity

- `Forwarded` (RFC 7239) can carry `for`, `by` and protocol; the RFC says it is optional and recommends it off by default. [@rfc7239] `X-Forwarded-For` is a de facto predecessor; I did not open a source for it, so details are not stated here.
- It cannot be relied on: any node, including the client, can alter it, and allow-listing proxies does not make earlier entries trustworthy. [@rfc7239]
- PROXY protocol prepends connection info for non-HTTP-aware hops, e.g. `PROXY TCP4 192.168.0.1 192.168.0.11 56324 443`. [@proxy-protocol] The receiver must see a complete valid header first, must be configured to expect it (no guessing), and should accept it only from trusted proxies. [@proxy-protocol]

### Which hop produced the error

| Code | Meaning | Usual question |
|---|---|---|
| 502 | invalid response from the upstream | upstream reset, malformed or protocol mismatch? |
| 503 | temporarily unable to handle | overloaded, no healthy backends, maintenance? |
| 504 | no timely upstream response | proxy timeout shorter than app latency? |

Definitions: [@rfc9110]. The "usual question" column is interpretation.

## Practical examples

Find the generating hop (standard curl flags; output not captured):

```sh
curl -sv https://example.org/ -o /dev/null   # note Server/Via headers, status
curl -sv --proxy http://proxy.example:3128 https://example.org/  # shows CONNECT
```

Worked derivation (practice): with a client-side 30 s timeout, proxy upstream timeout 60 s and app taking 45 s, the client gives up first and the proxy logs a late success; the 504 appears only if the proxy timeout is below app latency.

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| All requests logged from proxy IP | App ignores forwarding data | Log the raw header and peer address |
| Spoofed client IP in logs | Edge appends instead of overwriting; client can alter it [@rfc7239] | Send your own header from outside |
| Garbage or hang after enabling PROXY protocol | Sender/receiver mismatch; receiver must not guess the header [@proxy-protocol] | Capture first bytes on the port |
| Intermittent 502 | Upstream closes idle connections the proxy reuses | Proxy and app logs at the same time |
| 504 on slow endpoints | Proxy timeout below app latency | Compare timeouts |

## Trade-offs

- L4: lower overhead, no HTTP awareness, identity via PROXY protocol. L7: routing and retries, but terminates TLS and holds per-request state.
- Terminating TLS at the proxy: simpler certs ([certificates](topic:certificates-pki)), but backend loses end-to-end identity ([mTLS](topic:mtls)).
- Forwarding headers can leak internal topology; see RFC 7239 section 8.2 guidance (egress stripping). [@rfc7239]

## Troubleshooting

1. Identify the status code and who emitted it (headers, proxy logs).
2. Reproduce from each hop inward with `curl` against upstream directly.
3. Compare timeouts hop by hop.
4. For identity issues, print the peer address and the forwarded header at the app.

## Related topics

- [Load balancing](topic:load-balancing), [CDN](topic:cdn): proxies with extra duties.
- [HTTP](topic:http), [TLS](topic:tls), [Connection management](topic:connection-management): per-hop behaviour.
- [Service mesh and gateways](topic:service-mesh-gateways): proxies at scale. Defer.
