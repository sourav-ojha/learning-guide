---
domain: networking
topic: connection-management
type: guide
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
        supports: "either side may close at any time; implementations ought to anticipate asynchronous closes"
      - quote: "a client might have started to send a new request at the same time that the server has decided to close the \"idle\" connection"
        supports: "idle-close race: request in flight while server closes"
      - quote: "The conditions under which a client can automatically retry a sequence of outstanding requests are defined in Section 9.2.2"
        supports: "automatic retry is allowed only under conditions defined in HTTP semantics"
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
      - quote: "it MUST NOT interpret failure to respond to any specific probe as a dead connection"
        supports: "Failing to answer one keep-alive probe must not be treated as a dead connection"
      - quote: "cause perfectly good connections to break during transient Internet failures"
        supports: "Keep-alive probes can break good connections during transient failures"
      - quote: "consume unnecessary bandwidth"
        supports: "Keep-alive probes waste bandwidth"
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
        supports: "Application idle timeout should exceed the ALB idle timeout, or the ALB can return 502"
      - quote: "sets the HTTP client keepalive duration value for load balancers to 3600 seconds, or 1 hour"
        supports: "ALB closes connections after the client keepalive duration (default 3600 s) regardless of activity"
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
      - quote: "If a connection that's using a NAT gateway is idle for 350 seconds or more, the connection times out."
        supports: "Failure correlates with idle time near 350 s: NAT gateway drops idle connections"
  - id: node-http-agent
    title: "Node.js v22 documentation: HTTP"
    url: https://nodejs.org/docs/latest-v22.x/api/http.html
    org: OpenJS Foundation
    accessed: 2026-12-03
    section: "new Agent([options]); http.globalAgent; server.keepAliveTimeout"
    kind: official-docs
    volatility: slow
    anchors:
      - quote: "Default: 5000 (5 seconds)"
        supports: "Node server.keepAliveTimeout default is 5000 ms"
      - quote: "The agent now uses HTTP Keep-Alive and a 5 second timeout by default"
        supports: "http.globalAgent keep-alive enabled with 5 s timeout since v19"
      - quote: "Maximum number of sockets per host to leave open in a free state. Only relevant if keepAlive is set to true . Default: 256"
        supports: "http.Agent maxFreeSockets defaults to 256"
      - quote: "Determines how many concurrent sockets the agent can have open per origin."
        supports: "http.Agent maxSockets is per origin (default Infinity)"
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
  - id: aws-nat-metrics
    title: "NAT gateway metrics and dimensions"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/metrics-dimensions-nat-gateway.html
    org: AWS
    accessed: 2026-12-03
    section: "ErrorPortAllocation; IdleTimeoutCount"
    kind: official-docs
  - id: hikari-sizing
    title: "HikariCP: About Pool Sizing"
    url: https://github.com/brettwooldridge/HikariCP/wiki/About-Pool-Sizing
    org: HikariCP project
    accessed: 2026-12-02
    kind: engineering
    anchors:
      - quote: "connections = ((core_count * 2) + effective_spindle_count)"
        supports: "HikariCP pool-size starting formula: cores x 2 + effective spindles"
---

## Why it matters

Most "random" 502s, resets and `ECONNRESET` errors on healthy services are lifetime mismatches: one hop closed a connection that another still believed was open. Pool sizing causes the opposite problem, where a fleet of well-behaved clients exhausts a database or NAT gateway.

## The 80/20

- Connections are expensive to open (derivation: at least one RTT for TCP, more with TLS) and cheap to reuse, so pool and reuse them.
- HTTP keep-alive is reuse permission [@rfc9112]. TCP keepalive is a liveness probe, off by default [@rfc1122]. Different layers, different knobs.
- Each hop has an idle timeout. Order them so the **client's idle timeout is shortest and the origin's longest**; the side that closes first should be the one that can't be surprised.
- Pools cap concurrency. Size them from the downstream's capacity, not from the client's thread count [@hikari-sizing].
- Middleboxes drop state silently; keepalive probes or application pings keep it alive [@aws-nat-troubleshoot].

Defer: HTTP/2 multiplexing and GOAWAY details ([HTTP versions](topic:http-versions)), TCP keepalive sysctl names, connection draining during deploys.

## How it works

### Persistence and reuse

HTTP/1.1 connections persist by default; either side can send `Connection: close`, and either side may close at any time, so implementations ought to anticipate asynchronous closes [@rfc9112]. HTTP/1.0 persisted only with an explicit keep-alive option [@rfc9112].

```
client            ALB (idle 60s)           app (idle limit)
  | req 1 ---------> | ---- req 1 --------> |
  | <------ resp ---- | <---- resp --------- |
  |     ... idle ...                         | app closes at its limit
  | req 2 ---------> | ---- req 2 --------> X  (FIN already sent)
  | <---- 502 ------- |
```

The race is inherent: a request in flight while the peer closes looks like a failure after the request was sent [@rfc9112]. The ALB documentation describes exactly this and says to configure the application's idle timeout larger than the load balancer's [@aws-alb-attributes].

### TCP keepalive

RFC 1122 makes keepalives optional, requires an application-level on/off switch defaulting to off, and a configurable idle interval defaulting to no less than two hours. It warns that failing to answer one probe must not be treated as a dead connection, and that the probes can break good connections during transient failures and waste bandwidth [@rfc1122]. Its main use: servers that would otherwise hold resources forever after a client vanishes [@rfc1122]. Where a stack enables it, a two-hour default does nothing for a 350 s NAT timeout, so you set the interval explicitly (OS and library specific; check yours).

### Idle timeouts along the path

| Hop | Behaviour |
|---|---|
| ALB | Closes after 60 s idle by default (1 to 4000 s). HTTP/2 PING frames do not reset it. Separately closes gracefully after the client keepalive duration (default 3600 s) regardless of activity [@aws-alb-attributes] |
| NAT gateway | Drops flow after 350 s idle; the next packet gets RST, not FIN [@aws-nat-troubleshoot] |
| Node `http` server | `server.keepAliveTimeout` defaults to 5000 ms in v22, so a stock server closes idle connections far sooner than an ALB's 60 s [@node-http-agent] |
| Other servers, proxies, client libraries | Own settings; check each default in its documentation |

A client that sleeps between calls for longer than the shortest timeout will find its pooled socket dead on the next use. The failure shows as a reset or timeout on the first request after a quiet period.

### Pools

Node's `http.Agent` illustrates the knobs: `keepAlive` (default false), `maxSockets` per origin (default Infinity), `maxTotalSockets`, `maxFreeSockets` (default 256), and a `timeout` [@node-http-agent]. Since v19 the default `http.globalAgent` differs: keep-alive enabled, 5 s timeout [@node-http-agent]. So default `http.request` calls reuse sockets, but a `new http.Agent()` leaves `keepAlive` false, keeps no idle sockets, and pays the handshake and port churn per request.

Database pools are different: the pool is the concurrency limiter. HikariCP's guidance is a small pool, starting near cores x 2 plus effective spindles and then load testing; it reports that more threads than that only help when blocking leaves CPU idle [@hikari-sizing]. Treat the formula as a start, not a rule: the page itself says SSD behaviour was not analysed.

## Practical examples

**Node client with reuse and bounded concurrency** (configuration pattern, from the documented options [@node-http-agent]):

```js
const agent = new http.Agent({
  keepAlive: true,
  maxSockets: 50,       // per origin; default is Infinity
  maxFreeSockets: 10,   // idle sockets kept; default 256
});
```

**Fleet arithmetic (derivation, example numbers).** 40 pods x pool of 10 = 400 database connections. If the database allows 200, the fleet cannot fully scale; either shrink pools or add a pooling proxy. Autoscaling to 80 pods doubles the demand.

**NAT port arithmetic.** Each NAT gateway IPv4 address supports up to 55,000 simultaneous connections to each unique destination (destination IP, port and protocol) [@aws-nat-basics]. Inference: clients that open a connection per request and abandon it consume that budget; pooling and closing idle sockets release it.

**Ordering timeouts (derivation).** Client idle 30 s < ALB idle 60 s < app idle 75 s. Anything the client holds is dropped by the client first, so it never reuses a socket another hop has already closed.

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Intermittent 502 from ALB after quiet periods | App idle timeout shorter than ALB's; a stock Node server's 5 s `keepAliveTimeout` is the classic case [@aws-alb-attributes] [@node-http-agent] | Compare timeouts; packet capture on target shows FIN before request |
| `ECONNRESET` on first call after idle | NAT/LB dropped state, RST on next packet [@aws-nat-troubleshoot] | Failure correlates with idle time near 350 s or 60 s |
| Long uploads cut off | Idle timeout while no bytes flow | Send data before the timeout [@aws-alb-attributes] |
| New connections fail, existing work | NAT connection limit for a destination | CloudWatch `ErrorPortAllocation` above zero (no source port could be allocated); rising `IdleTimeoutCount` suggests clients reusing stale connections [@aws-nat-metrics]; the per-destination limit itself is from [@aws-nat-basics] |
| Requests queue while database is idle | Pool too small or leaked connections | Pool wait metric versus active count |
| Database refuses connections after scale-out | Sum of pools above server limit | Count clients x pool size (derivation) |

## Trade-offs

- **Long vs short idle timeout:** long saves handshakes but holds server and NAT state; short frees resources but forces reconnects.
- **TCP keepalive vs application ping:** keepalive is cheap and invisible to HTTP proxies; an ALB does not count HTTP/2 PING as activity [@aws-alb-attributes], so only data resets it.
- **Big vs small pool:** big hides slowness until the downstream saturates; small queues in the client where it is visible [@hikari-sizing].
- **Retry on stale reuse:** fixes the idle race but can duplicate a non-idempotent request; RFC 9112 defers the conditions under which a client can automatically retry to HTTP semantics [@rfc9112].

## Troubleshooting

1. Note idle time before the failure; compare to each hop's timeout.
2. Check who closed: capture on the server (`tcpdump`) and look for FIN or RST before the failed request.
3. List timeouts client to origin; apply the ordering rule.
4. If a NAT or firewall is in the path, enable keepalive under its timeout.
5. Check pool metrics: active, idle, waiting; compare total demand with downstream limits.

## Related topics

- [Timeouts and retries](topic:timeouts-retries): what to do when reuse fails.
- [NAT](topic:nat): flow state and port limits.
- [Load balancing](topic:load-balancing) and [cloud load balancers](topic:cloud-load-balancers): where idle timeouts live.
- [TCP](topic:tcp): the keepalive probe mechanics. Defer: HTTP/2 multiplexing.
