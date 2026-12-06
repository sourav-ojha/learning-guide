---
domain: networking
topic: connection-management
type: notes
title: Connection management, pooling and keep-alive
updated: 2026-12-03
references:
  - id: rfc9112
    title: "RFC 9112: HTTP/1.1"
    url: https://www.rfc-editor.org/rfc/rfc9112
    org: IETF
    author: R. Fielding, M. Nottingham, J. Reschke (Eds.)
    accessed: 2026-12-02
    section: "9.3 Persistence; 9.3.1 Retrying Requests; 9.5 Failures and Timeouts"
    kind: spec
    anchors:
      - quote: "HTTP/1.1 defaults to the use of \"persistent connections\""
        supports: "HTTP/1.1 connections persist by default"
      - quote: "Connections can be closed at any time, with or without intention. Implementations ought to anticipate the need to recover from asynchronous close events"
        supports: "either side may close at any time; implementations ought to be ready to recover"
      - quote: "a client might have started to send a new request at the same time that the server has decided to close the \"idle\" connection"
        supports: "idle race: request sent as server closes idle connection"
      - quote: "A client, server, or proxy MAY close the transport connection at any time"
        supports: "any hop may close an idle connection"
  - id: rfc1122
    title: "RFC 1122: Requirements for Internet Hosts -- Communication Layers"
    url: https://www.rfc-editor.org/rfc/rfc1122
    org: IETF
    author: R. Braden (Ed.)
    published: 1989-10
    accessed: 2026-12-02
    section: "4.2.3.6 TCP Keep-Alives"
    kind: spec
    anchors:
      - quote: "MUST default to no less than two hours"
        supports: "TCP keepalive idle interval defaults to no less than two hours"
      - quote: "they MUST default to off"
        supports: "TCP keepalives default to off"
      - quote: "if a keep-alive mechanism is implemented it MUST NOT interpret failure to respond to any specific probe as a dead connection"
        supports: "Probe loss alone must not be read as a dead connection"
  - id: aws-alb-attributes
    title: "Elastic Load Balancing: Edit attributes for your Application Load Balancer"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-load-balancer-attributes.html
    org: AWS
    accessed: 2026-12-03
    section: "Connection idle timeout; HTTP client keepalive duration"
    kind: official-docs
    anchors:
      - quote: "By default, Elastic Load Balancing sets the idle timeout value for your load balancer to 60 seconds"
        supports: "ALB idle timeout defaults to 60 seconds"
      - quote: "We also recommend that you configure the idle timeout of your application to be larger than the idle timeout configured for the load balancer"
        supports: "AWS recommends the application idle timeout be larger than the ALB idle timeout"
      - quote: "the load balancer might send a request to the application before it receives the packet indicating that the connection is closed"
        supports: "If the application closes ungracefully, the ALB can send a request before it learns the connection is closed"
      - quote: "the load balancer sends an HTTP 502 Bad Gateway error to the client"
        supports: "In that case the ALB returns 502 to the client"
  - id: aws-nat-troubleshoot
    title: "Amazon VPC User Guide: Troubleshoot NAT gateways"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-troubleshooting.html
    org: AWS
    accessed: 2026-12-03
    section: "Internet connection drops after 350 seconds; Cannot initiate more connections"
    kind: official-docs
    anchors:
      - quote: "you can enable TCP keepalive on the instance with a value less than 350 seconds"
        supports: "Enable TCP keepalive below the 350 s NAT idle timeout"
      - quote: "a NAT gateway returns an RST packet to any resources behind the NAT gateway that attempt to continue the connection"
        supports: "After timeout the NAT gateway answers later packets with RST, not FIN"
  - id: node-http-agent
    title: "Node.js v22 documentation: HTTP"
    url: https://nodejs.org/docs/latest-v22.x/api/http.html
    org: OpenJS Foundation
    accessed: 2026-12-03
    section: "new Agent([options]); http.globalAgent; server.keepAliveTimeout"
    kind: official-docs
    anchors:
      - quote: "The agent now uses HTTP Keep-Alive and a 5 second timeout by default"
        supports: "http.globalAgent keep-alive enabled with 5 s timeout since v19"
      - quote: "Timeout in milliseconds. Default: 5000 (5 seconds)."
        supports: "http.Server keepAliveTimeout defaults to 5000 ms (v22 docs)"
      - quote: "'lifo' selects the most recently used socket, while 'fifo' selects the least recently used socket"
        supports: "Agent hands out free sockets LIFO or FIFO"
      - quote: "Maximum number of sockets to allow per host"
        supports: "Agent maxSockets caps sockets per host"
      - quote: "Timeout in milliseconds. Default: 5000 (5 seconds)."
        supports: "Raise Node's keepAliveTimeout above the ALB idle timeout; the 5 s default is too short"
  - id: aws-nat-basics
    title: "NAT gateway basics (Amazon VPC User Guide)"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-basics.html
    org: AWS
    accessed: 2026-12-03
    section: "NAT gateway basics"
    kind: official-docs
    anchors:
      - quote: "Each IPv4 address can support up to 55,000 simultaneous connections to each unique"
        supports: "NAT gateway 55,000 simultaneous connections per IPv4 address per unique destination"
  - id: hikari-sizing
    title: "HikariCP: About Pool Sizing"
    url: https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing
    org: HikariCP project
    accessed: 2026-12-02
    kind: engineering
    anchors:
      - quote: "connections = ((core_count * 2) + effective_spindle_count)"
        supports: "HikariCP pool-size starting formula: cores x 2 + effective spindles"
      - quote: "anything beyond this would start slowing down due to the overhead of context switching"
        supports: "Connections beyond core count slow down from context-switch overhead (ignoring disk and network waits)"
      - quote: "because threads become blocked on I/O, we can actually get more work done by having a number of connections/threads that is greater than the number of"
        supports: "Disk and network waits mean more threads than cores can help"
---

## Core ideas

- A new connection costs round trips before the first byte of data (derivation: one RTT for the TCP handshake, more for TLS), so clients reuse connections.
- HTTP keep-alive and TCP keepalive are unrelated. HTTP/1.1 connections persist by default [@rfc9112]; TCP keepalive is an optional probe, off by default [@rfc1122].
- Every hop (client, proxy, load balancer, NAT, server) has its own idle timeout. Whoever closes first wins, and the other side learns only when it reuses the connection.
- A pool is a concurrency limit as much as a cache. Bigger is not faster [@hikari-sizing].

## Key mechanisms

- **Persistence.** After a response the connection stays open unless either side sends `Connection: close`. Either side may close at any time, and implementations ought to be ready to recover [@rfc9112].
- **Idle race.** A client sends a request just as the server closes an idle connection; the client sees a request in progress while the server sees an idle connection being closed [@rfc9112].
- **TCP keepalive.** Probe sent after an idle interval; a dead peer answers with RST, no answer means unreachable. Probe loss alone must not be read as a dead connection [@rfc1122].
- **Pool.** Idle sockets kept per origin, handed out LIFO or FIFO, capped per origin and in total [@node-http-agent].
- **Middlebox state.** Load balancers and NAT keep a table entry per flow and drop it after idle time [@aws-alb-attributes] [@aws-nat-troubleshoot].

## Facts worth remembering

| Fact | Value |
|---|---|
| RFC 1122 TCP keepalive | Optional, default off, default interval not below 2 hours [@rfc1122] |
| AWS ALB idle timeout | 60 s default, 1 to 4000 s [@aws-alb-attributes] |
| AWS ALB client keepalive duration | 3600 s default, 60 s to 7 days; closes gracefully, not on idle [@aws-alb-attributes] |
| AWS ALB and HTTP/2 PING | Does not reset the idle timeout [@aws-alb-attributes] |
| AWS NAT gateway idle timeout | 350 s; later packets get RST, no FIN [@aws-nat-troubleshoot] |
| NAT gateway ports | Up to 55,000 simultaneous connections per IPv4 address to each unique destination (IP, port, protocol) [@aws-nat-basics] |
| Node `http.Agent` | New Agent: `keepAlive` false, `maxSockets` Infinity, `maxFreeSockets` 256; `http.globalAgent` has keep-alive on since v19 [@node-http-agent] |
| Node `http` server | `keepAliveTimeout` 5000 ms default (v22), shorter than ALB 60 s: classic 502 cause [@node-http-agent] [@aws-alb-attributes] |
| Pool size starting point | cores x 2 + effective spindles; load test around it [@hikari-sizing] |

## Common misconceptions

- **"Keep-alive keeps the connection alive forever."** It only permits reuse; any hop may close an idle connection [@rfc9112].
- **"TCP keepalive is on."** Off by default per RFC 1122 [@rfc1122].
- **"More pool connections, more throughput."** HikariCP's page says connections beyond core count slow down from context-switching overhead, though disk and network waits make the real optimum higher [@hikari-sizing].
- **"A NAT gateway closes connections politely."** It sends RST on the next packet, no FIN [@aws-nat-troubleshoot].

## Practical implications

- Raise Node's `server.keepAliveTimeout` above the ALB idle timeout; the 5 s default is too short [@node-http-agent].
- Make the server-side idle timeout larger than every upstream hop's. AWS recommends the application idle timeout be larger than the ALB's; otherwise, if the application closes ungracefully, the ALB can send a request first and return 502 [@aws-alb-attributes].
- Where NAT is in the path, enable TCP keepalive below 350 s [@aws-nat-troubleshoot].
- Total pool sizes across all instances must fit the database connection limit (derivation).
- Retry on reused-connection failures only when the request is safe to repeat (see [timeouts and retries](topic:timeouts-retries)).

## Terminology

| Term | Meaning |
|---|---|
| Keep-alive (HTTP) | Persistent connection reuse across requests |
| TCP keepalive | Idle-time probes at the TCP layer |
| Idle timeout | Inactivity period after which a hop drops the connection |
| Connection pool | Bounded set of reusable connections |
