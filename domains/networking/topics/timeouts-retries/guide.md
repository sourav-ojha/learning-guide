---
domain: networking
topic: timeouts-retries
type: guide
title: Timeouts, retries and backoff
updated: 2026-12-03
references:
  - id: aws-timeouts-retries
    title: "Timeouts, retries and backoff with jitter (Amazon Builders' Library)"
    url: https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter
    org: AWS
    author: Marc Brooker
    published: 2019-12
    accessed: 2026-12-03
    kind: engineering
    anchors:
      - quote: "acceptable rate of false timeouts (such as 0.1%)"
        supports: "Example false-timeout rate 0.1% at p99.9"
      - quote: "the load on the database will increase 243x"
        supports: "Three retries at each of five layers gives 243x database load"
      - quote: "a five-deep stack of service calls. It ends with a query to a database, and three retries at each layer"
        supports: "The AWS example is a five-deep stack with three retries at each layer"
      - quote: "we improved the system by establishing these connections when a process started up, but before receiving traffic"
        supports: "Opening connections at startup fixed the 20 ms timeout errors that appeared after deployments"
      - quote: "We avoid this amplification by retrying only when we observe that the dependency is healthy."
        supports: "Retry only when the dependency appears healthy"
  - id: rfc9110
    title: "RFC 9110: HTTP Semantics"
    url: https://www.rfc-editor.org/rfc/rfc9110
    org: IETF
    author: R. Fielding, M. Nottingham, J. Reschke (Eds.)
    accessed: 2026-12-02
    section: "9.2.2 Idempotent Methods"
    kind: spec
    anchors:
      - quote: "A proxy MUST NOT automatically retry non-idempotent requests"
        supports: "Proxies must not automatically retry non-idempotent requests"
      - quote: "A client SHOULD NOT automatically retry a request with a non-idempotent method unless it has some means to know that the request semantics are actually idempotent"
        supports: "Clients should not auto-retry non-idempotent methods unless they know the request is idempotent"
      - quote: "PUT , DELETE , and safe request methods are idempotent"
        supports: "PUT, DELETE and safe methods are idempotent"
  - id: grpc-deadlines
    title: "gRPC: Deadlines"
    url: https://grpc.io/docs/guides/deadlines/
    org: gRPC
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "By default, gRPC does not set a deadline"
        supports: "gRPC has no deadline by default"
      - quote: "A gRPC server deals with this situation by automatically cancelling a call ( CANCELLED status) once a deadline set by the client has passed."
        supports: "gRPC cancels the call server-side on deadline expiry"
  - id: sre-overload
    title: "Site Reliability Engineering: Handling Overload"
    url: https://sre.google/sre-book/handling-overload/
    org: Google
    accessed: 2026-12-02
    section: "Deciding to Retry"
    kind: engineering
    anchors:
      - quote: "a per-request retry budget of up to three attempts"
        supports: "Per-request cap of three attempts"
      - quote: "A request will only be retried as long as this ratio is below 10%"
        supports: "Per-client retry budget of 10%"
      - quote: "they return an \"overloaded; don't retry\" error response instead of the standard \"task overloaded\" error that triggers retries"
        supports: "Backends that give up should say 'overloaded, don't retry'"
---

## Why it matters

Missing timeouts hang threads; naive retries turn a brief slowdown into an outage. Together they decide whether a failing dependency stays a blip or cascades.

## The 80/20

- Set a connect timeout and an overall deadline on every call. gRPC, for one, has no deadline by default [@grpc-deadlines].
- Derive timeouts from the downstream's latency percentile and a tolerated false-timeout rate, not from a round number [@aws-timeouts-retries].
- Retry only idempotent operations, or make them idempotent with a token [@rfc9110] [@aws-timeouts-retries].
- Cap attempts and cap retries as a share of traffic [@sre-overload].
- Backoff plus jitter; retry at one layer [@aws-timeouts-retries] [@sre-overload].

Defer: circuit breaker tuning, hedged requests, adaptive concurrency limits.

## How it works

### Timeouts and deadlines

A **timeout** is a duration; a **deadline** is a moment. A timeout turns into a deadline when the call begins [@grpc-deadlines]. For a request that fans out, carry the deadline: each hop spends part of it and passes on what is left. gRPC propagates the remaining time as a relative value, which avoids clock skew, and propagation is automatic in some language implementations but not others [@grpc-deadlines].

Choosing numbers [@aws-timeouts-retries]: decide an acceptable rate of false timeouts (the article's example is 0.1%), take the downstream latency at that percentile (p99.9), and add allowance for network latency; pad it when p99.9 sits near the median. Measure latency including connection setup: a 20 ms timeout produced errors after deployments because it included new secure connection setup, and opening connections at startup fixed it [@aws-timeouts-retries]. Check whether your client's timeout covers DNS and TLS [@aws-timeouts-retries].

Three distinct timeouts (derivation):

```
connect   TCP (and TLS) setup          short: a healthy peer answers fast
read      gap between bytes            medium: detects stalled servers
total     whole call incl. retries     the one callers actually care about
```

On expiry the client stops waiting, but the server may continue. gRPC cancels the call server-side, yet the application must stop its own work [@grpc-deadlines]. Hence the timeout does not tell you whether the operation happened.

### What is safe to retry

A method is idempotent if repeated identical requests have the same intended effect as one. PUT, DELETE and the safe methods are; clients should not automatically retry other methods unless they know the request is idempotent or can tell the original was never applied, and proxies must not [@rfc9110]. "Intended effect" matters: it concerns server state, not the response, so a repeated DELETE may return 404 (derivation).

To retry a POST, send a client-generated idempotency token that the server records; the AWS article cites EC2 RunInstances [@aws-timeouts-retries]. Read-only APIs are usually safe; side-effecting ones need idempotency [@aws-timeouts-retries].

### Backoff and jitter

Exponential backoff with a cap and a limited number of attempts [@aws-timeouts-retries]. Without jitter all clients that failed together retry together. Add randomness; the same applies to periodic jobs, where clients on one-per-minute schedules pile into the start of each minute [@aws-timeouts-retries]. One common form (derivation): `sleep = random(0, min(cap, base * 2^attempt))`.

For scheduled work the article suggests a consistent per-host offset rather than a fresh random value, to keep failures reproducible [@aws-timeouts-retries].

### Retry amplification

```
client -> edge -> service -> backend -> database
 3 attempts at each layer: 3^5 = 243
```

The AWS article says that with three retries at each of five layers the database load rises 243x, making recovery unlikely [@aws-timeouts-retries]. Derivation: 243 is 3^5, which counts 3 attempts per layer; 3 retries is 4 attempts per layer, so the worst case is 4^5 = 1024x. Mitigations:

- Retry at a single point in the stack [@aws-timeouts-retries]; Google's rule is the layer directly above the one that is failing [@sre-overload].
- Per-request cap (3 attempts) plus per-client budget (retries under 10% of requests), reducing the amplification from just under 3x to about 1.1x in the general case [@sre-overload].
- Token bucket: tokens allow retries, after which they proceed at a fixed rate [@aws-timeouts-retries].
- Retry only when the dependency appears healthy [@aws-timeouts-retries]; backends that give up should say "overloaded, don't retry" [@sre-overload].
- Circuit breakers can stop retries, but they add modal behaviour that is hard to test and can slow recovery [@aws-timeouts-retries].

## Practical examples

**Deadline arithmetic (derivation, example numbers).** Caller budget 1000 ms. Service A spends 100 ms, leaving 900 ms. Calling B with a 400 ms per-attempt timeout and 2 attempts needs 800 ms plus backoff; with 100 ms backoff that is 900 ms, no slack. Either shorten the per-attempt timeout to about 300 ms or allow a single attempt.

**Amplification arithmetic.** Normal 1,000 req/s at the database. Under failure with 3 attempts at each of 2 layers, up to 9,000 req/s (derivation: 3 x 3). A 10% budget at each layer caps this near 1.2x (1.1 x 1.1).

**Idempotency token pattern** (shape, example values):

```
POST /payments
Idempotency-Key: 8f3c-example
```

The server stores the key with the result and returns the stored result on repeats.

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Latency spike turns into outage | Retry amplification [@aws-timeouts-retries] | Request rate at the dependency far above client rate |
| Duplicate orders or charges | Non-idempotent retry after timeout [@rfc9110] | Duplicate keys in logs; server finished first attempt |
| Errors right after deploy | Timeout includes connection setup [@aws-timeouts-retries] | Errors concentrate on first requests per instance |
| Thundering herd at minute start | Unjittered periodic jobs [@aws-timeouts-retries] | Traffic spikes at clock boundaries |
| Threads stuck | No deadline [@grpc-deadlines] | Thread dump shows blocked reads |
| Server works after client gave up | No cancellation handling [@grpc-deadlines] | Work completed with no client waiting |

## Trade-offs

- **Tight vs loose timeout:** tight cuts tail latency but raises false timeouts, which become retries; loose holds resources longer.
- **More attempts vs budget:** attempts help rare transient faults; budgets protect during widespread ones [@sre-overload].
- **Retry at the edge vs deep:** deep retries are closer to the fault but multiply across layers; single-point retry bounds load [@aws-timeouts-retries].
- **Circuit breaker:** protects the dependency, adds hard-to-test behaviour [@aws-timeouts-retries].

## Troubleshooting

1. Compare request rate at each tier; a ratio above the client rate indicates retries.
2. Find which layers retry; reduce to one.
3. Compare each timeout with the downstream percentile; check it covers connection setup.
4. For duplicates, check whether the first attempt completed and whether the operation was idempotent.
5. Verify deadlines propagate: remaining time should shrink down the call chain.

## Related topics

- [Connection management](topic:connection-management): stale pooled connections are a common retry trigger.
- [Latency and performance](topic:latency-performance): percentiles used to choose timeouts.
- [Load balancing](topic:load-balancing): LB-level retries count as another layer.
- Defer: hedging, adaptive concurrency.
