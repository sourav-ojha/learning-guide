---
domain: networking
topic: timeouts-retries
type: notes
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
      - quote: "the load on the database will increase 243x"
        supports: "243x amplification example"
      - quote: "a five-deep stack of service calls. It ends with a query to a database, and three retries at each layer"
        supports: "The AWS example is a five-deep stack with three retries at each layer"
      - quote: "the timer included establishing a new secure connection, which was reused on subsequent requests"
        supports: "A 20 ms timeout failed after deploys because it included new TLS connection setup"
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
        supports: "Proxies must not auto-retry non-idempotent requests"
      - quote: "A client SHOULD NOT automatically retry a request with a non-idempotent method unless it has some means to know that the request semantics are actually idempotent"
        supports: "Clients should not auto-retry non-idempotent methods unless they know the request is idempotent"
      - quote: "PUT , DELETE , and safe request methods are idempotent"
        supports: "PUT, DELETE and safe methods are idempotent"
      - quote: "the GET , HEAD , OPTIONS , and TRACE methods are defined to be safe"
        supports: "GET, HEAD, OPTIONS and TRACE are the safe methods"
  - id: grpc-deadlines
    title: "gRPC: Deadlines"
    url: https://grpc.io/docs/guides/deadlines/
    org: gRPC
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "By default, gRPC does not set a deadline"
        supports: "gRPC has no deadline by default"
      - quote: "gRPC converts the deadline to a timeout from which the already elapsed time is already deducted"
        supports: "A server calling onward passes the remaining time as a relative timeout, avoiding clock skew"
      - quote: "the server application is responsible for stopping any activity it has spawned to service the RPC"
        supports: "After expiry the client stops waiting and the server must stop its own work"
  - id: sre-overload
    title: "Site Reliability Engineering: Handling Overload"
    url: https://sre.google/sre-book/handling-overload/
    org: Google
    accessed: 2026-12-02
    section: "Deciding to Retry"
    kind: engineering
    anchors:
      - quote: "reduces the growth to just 1.1x in the general case"
        supports: "10% retry budget reduces worst-case growth to about 1.1x"
      - quote: "A request will only be retried as long as this ratio is below 10%"
        supports: "Retries only while under 10% of requests"
      - quote: "we implement a per-request retry budget of up to three attempts"
        supports: "Google caps retries at three attempts per request"
      - quote: "the number of requests will grow significantly, to somewhere just below 3X"
        supports: "Without a per-client budget, worst-case load grows to just under 3x"
---

## Core ideas

- Every remote call needs a connect timeout and an overall deadline; gRPC has no deadline unless you set one, so a client can wait forever [@grpc-deadlines].
- A retry is only safe if repeating the request has the same effect: idempotency [@rfc9110].
- Retries multiply load exactly when a dependency is weakest. Bound them with attempt limits and budgets [@sre-overload].
- Backoff spaces retries out; jitter stops clients retrying in lockstep [@aws-timeouts-retries].
- Retry at one layer only.

## Key mechanisms

- **Timeout vs deadline.** A timeout is a duration; a deadline is a fixed point in time. A timeout becomes a deadline when the call starts [@grpc-deadlines].
- **Propagation.** A server calling onward passes on the remaining time, sent as a relative timeout to avoid clock skew; defaults differ by gRPC language [@grpc-deadlines].
- **Choosing a value.** Pick an acceptable false-timeout rate (example: 0.1%), use the downstream percentile that matches (p99.9), add network allowance [@aws-timeouts-retries].
- **Cancellation.** After expiry the client stops waiting; the server must stop its own work [@grpc-deadlines].
- **Budgets.** Google: up to 3 attempts per request, and retry only while retries are under 10% of the client's requests [@sre-overload].
- **Token bucket.** Retries spend tokens, then continue at a fixed rate [@aws-timeouts-retries].

## Facts worth remembering

| Fact | Value |
|---|---|
| Idempotent methods | PUT, DELETE and safe methods (GET, HEAD, OPTIONS, TRACE) [@rfc9110] |
| Client rule | SHOULD NOT auto-retry non-idempotent methods; proxies MUST NOT [@rfc9110] |
| Amplification example | AWS: 3 retries at each of 5 layers, 243x database load [@aws-timeouts-retries]; derivation: 243 = 3^5 counts 3 attempts per layer, while 3 retries (4 attempts) gives 4^5 = 1024x |
| Google per-client budget | 10% retries, bringing amplification to about 1.1x in the general case [@sre-overload] |
| Google per-request cap | 3 attempts, worst case just under 3x without a client budget [@sre-overload] |

## Common misconceptions

- **"Retries improve reliability."** Only for transient, isolated faults; during overload they deepen it [@aws-timeouts-retries].
- **"A timeout means the request failed."** It means the client stopped waiting; the server may still complete it [@grpc-deadlines].
- **"POST is never retryable."** It is if you add an idempotency token; EC2 RunInstances does [@aws-timeouts-retries].
- **"Retry every layer for safety."** Causes combinatorial explosion [@sre-overload].
- **"Circuit breakers fix it."** They add modal behaviour that is hard to test [@aws-timeouts-retries].

## Practical implications

- Set timeouts in a well-tested client; check whether they cover DNS and TLS. A 20 ms timeout failed after deploys because it included new TLS setup [@aws-timeouts-retries].
- Add jitter to periodic jobs too [@aws-timeouts-retries].
- Make retried writes idempotent with a request token.
- Give the outer deadline room for inner attempts (derivation: inner timeout x attempts must fit).

## Terminology

| Term | Meaning |
|---|---|
| Deadline | Absolute time after which the caller stops waiting [@grpc-deadlines] |
| Idempotent | Repeats have the same intended effect as one [@rfc9110] |
| Retry budget | Cap on retries as a fraction of traffic [@sre-overload] |
| Jitter | Randomness added to delays |
| Retry amplification | Load multiplied by stacked retries |
