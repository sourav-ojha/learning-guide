---
domain: networking
topic: http-caching
type: guide
title: HTTP caching
updated: 2026-12-02
references:
  - id: rfc9111
    title: "RFC 9111: HTTP Caching"
    url: https://www.rfc-editor.org/rfc/rfc9111
    org: IETF
    accessed: 2026-12-02
    section: "3 Storing Responses; 3.5; 4.1 Calculating Cache Keys with the Vary Header Field; 4.2 Freshness; 4.3 Validation; 4.4 Invalidating Stored Responses; 5.2 Cache-Control"
    kind: spec
    anchors:
      - quote: 'A shared cache MUST NOT use a cached response to a request with an Authorization header field'
        supports: 'a shared cache must not reuse a response to an Authorization request unless a Cache-Control directive allows it'
      - quote: 'unless the response contains a Cache-Control field with a response directive'
        supports: 'the exception depends on a response directive allowing shared-cache storage'
      - quote: 'also permits a shared cache to reuse a response to a request containing an Authorization header field'
        supports: 'must-revalidate and s-maxage permit shared-cache reuse for Authorization requests'
      - quote: 'public permits a shared cache to reuse a response to a request containing an Authorization header field'
        supports: 'public permits shared-cache reuse for Authorization requests'
      - quote: 'A cache MUST NOT use heuristics to determine freshness when an explicit expiration time is present in the stored response.'
        supports: 'heuristic freshness must not be used when an explicit expiration time exists'
      - quote: 'A cache MUST invalidate the target URI'
        supports: 'a cache must invalidate the target URI on a non-error response to an unsafe method'
      - quote: 'the cache MUST generate an error response rather than reuse the stale response. The generated status code SHOULD be 504 (Gateway Timeout)'
        supports: 'must-revalidate: a disconnected cache generates an error, 504 recommended (SHOULD)'
      - quote: "A cache MUST NOT store a response to a request unless"
        supports: "A cache must not store a response unless it understands the method and status, no-store is absent, and there is a storability signal"
      - quote: "the no-store cache directive is not present in the response"
        supports: "A cache must not store a response unless no-store is absent"
      - quote: "a private response directive, if the cache is not shared"
        supports: "Storability signals: public, private (private caches only), Expires, max-age, s-maxage (shared only), or a heuristically cacheable status"
      - quote: "a status code that is defined as heuristically cacheable"
        supports: "Storability signal: a status that is heuristically cacheable"
      - quote: "A stored response with a Vary header field value containing a member \"*\" always fails to match"
        supports: "Vary: * never matches"
      - quote: "the cache MUST NOT use that stored response without revalidation unless all the presented request header fields nominated by that Vary field value match"
        supports: "If the stored response has Vary, it is reusable only when the named request headers match those of the original request"
      - quote: "The unqualified private response directive indicates that a shared cache MUST NOT store the response"
        supports: "private: shared caches must not store"
  - id: rfc9110
    title: "RFC 9110: HTTP Semantics"
    url: https://www.rfc-editor.org/rfc/rfc9110
    org: IETF
    accessed: 2026-12-02
    section: "8.8.1 Weak versus Strong; 8.8.2 Last-Modified; 8.8.3 ETag; 12.5.5 Vary; 15.4.5 304 Not Modified"
    kind: spec
    anchors:
      - quote: 'The server generating a 304 response MUST generate any of the following header fields that would have been sent in a 200 (OK) response'
        supports: 'A 304 must carry the Cache-Control, Expires, ETag, Vary, Date and Content-Location fields that a 200 would have, so the cache can update its stored metadata'
      - quote: 'Weak validators are only usable when the client does not require exact equality with previously obtained representation data, such as when validating a cache entry'
        supports: 'weak ETags suit cache validation but not uses needing exact equality'
      - quote: 'Strong validators are usable for all conditional requests, including cache validation, partial content ranges, and "lost update" avoidance.'
        supports: 'strong validators cover range requests and lost-update avoidance; weak ones only cache validation-type uses'
      - quote: "same validator for a representation with a gzip content coding applied as it does for a representation with no content coding, then that validator is weak"
        supports: "Weak vs strong ETags: a weak ETag survives re-compression, the same validator for gzip and identity representations is weak"
      - quote: "A client MUST NOT generate an If-Range header field containing an entity tag that is marked as weak"
        supports: "Strong is required for range requests: a weak ETag cannot be used in If-Range"
  - id: rfc8246
    title: "RFC 8246: HTTP Immutable Responses"
    url: https://www.rfc-editor.org/rfc/rfc8246
    org: IETF
    accessed: 2026-12-02
    section: "1 Introduction; 2 The Immutable Cache-Control Extension"
    kind: spec
    anchors:
      - quote: 'Clients SHOULD NOT issue a conditional request during the response''s freshness lifetime (e.g., upon a reload) unless explicitly overridden by the user'
        supports: 'immutable: clients should not revalidate during freshness, even on reload'
  - id: rfc5861
    title: "RFC 5861: HTTP Cache-Control Extensions for Stale Content"
    url: https://www.rfc-editor.org/rfc/rfc5861
    org: IETF
    accessed: 2026-12-02
    section: "3 The stale-while-revalidate Cache-Control Extension; 4 The stale-if-error Cache-Control Extension"
    kind: spec
    anchors:
      - quote: 'an error is any situation that would result in a 500, 502, 503, or 504 HTTP response status code being returned'
        supports: 'stale-if-error errors include 500, 502, 503, 504'
      - quote: "caches MAY serve the response in which it appears after it becomes stale, up to the indicated number of seconds"
        supports: "stale-while-revalidate=N: serve stale up to N seconds while refreshing in the background"
---

## Why it matters

Caching decides whether a request ever reaches your origin. Misconfigured headers produce the two classic production bugs: users seeing stale content after a deploy, and one user's private response served to another. Getting it right is the cheapest scaling lever you have.

## The 80/20

- **Three questions in order:** may this response be stored, does an incoming request match it, is it fresh (or revalidated) [@rfc9111].
- **Freshness comes from `Cache-Control`**: `s-maxage` for shared caches, then `max-age`, then `Expires`; without any, caches may guess from `Last-Modified` [@rfc9111].
- **Validators make staleness cheap.** `ETag` plus `If-None-Match` yields a bodyless 304 [@rfc9111][@rfc9110].
- **`Vary` extends the cache key; `private` keeps responses out of shared caches.** Most leaks are a missing one of these.
- **Version URLs instead of purging**: hashed filenames with `immutable` [@rfc8246].

Defer: heuristic details, `Warning`, cache extensions beyond RFC 5861, request-side directives (`max-stale`, `min-fresh`).

## How it works

### Storing

A cache must not store a response unless it understands method and status, `no-store` is absent, and there is a storability signal: `public`, `private` (private caches only), `Expires`, `max-age`, `s-maxage` (shared only), or a status that is heuristically cacheable [@rfc9111]. A shared cache must not reuse a response to a request with `Authorization` unless the response carries `must-revalidate`, `public` or `s-maxage` [@rfc9111].

### Matching: the cache key and Vary

The key is at least method plus target URI. If the stored response has `Vary`, it is reusable only when the named request headers match those of the original request; `Vary: *` never matches [@rfc9111]. `Vary` records which request fields influenced the response [@rfc9110].

```
GET /app.js  Accept-Encoding: br   -> stored, Vary: Accept-Encoding
GET /app.js  Accept-Encoding: gzip -> different variant, miss
GET /app.js  Accept-Encoding: br   -> hit
```

Varying on a high-cardinality header (`Cookie`, `User-Agent`) fragments the cache until hit ratio collapses (derived).

### Freshness

`fresh = freshness_lifetime > current_age`. Lifetime precedence: `s-maxage` (shared only), `max-age`, `Expires - Date`, then heuristics, which must not be used when an explicit time exists; with `Last-Modified`, a fraction of its age, typically 10% [@rfc9111]. Age counts time already spent in upstream caches, reported in `Age` [@rfc9111].

Worked example (derived): `Cache-Control: max-age=60, s-maxage=600`, `Age: 590` at a CDN. The CDN sees 10 s of freshness left; the browser, applying `max-age`, treats it as stale at age 60 and revalidates.

### Directives that change who may cache

| Directive | Effect |
|---|---|
| `no-store` | no storage, no reuse; not a reliable privacy mechanism [@rfc9111] |
| `no-cache` | may store, validate every time [@rfc9111] |
| `private` | shared caches must not store [@rfc9111] |
| `public` | explicitly cacheable [@rfc9111] |
| `must-revalidate` | once stale, must validate; if disconnected, error (504 recommended) [@rfc9111] |
| `immutable` | will not change during freshness; clients should not revalidate even on reload [@rfc8246] |
| `stale-while-revalidate=N` | serve stale up to N s while refreshing in background [@rfc5861] |
| `stale-if-error=N` | may serve stale when an error (500, 502, 503 or 504) is encountered [@rfc5861] |

### Validation

A stale entry is revalidated with `If-None-Match` (ETag) or `If-Modified-Since`; a 304 refreshes it [@rfc9111]. ETags are strong unless prefixed `W/`; weak ones suit cache validation but not range requests or lost-update protection [@rfc9110]. `Last-Modified` is compared as weak unless strength can be deduced [@rfc9110]. A 304 must carry the `Cache-Control`, `Expires`, `ETag`, `Vary`, `Date` and `Content-Location` fields that a 200 would have, so the cache can update metadata [@rfc9110].

### Invalidation

A cache must invalidate the target URI when it receives a non-error (2xx or 3xx) response to an unsafe request method such as PUT, POST or DELETE [@rfc9111]. That reaches only caches on that path: your CDN will not learn of a change made by another route (derived). Use versioned URLs, or the CDN's purge API (see [CDN](topic:cdn)).

## Practical examples

```
# hashed static asset
Cache-Control: public, max-age=31536000, immutable
# HTML shell
Cache-Control: no-cache
ETag: "v42"
# per-user API
Cache-Control: private, max-age=0, must-revalidate
# tolerate origin outages
Cache-Control: max-age=60, stale-while-revalidate=30, stale-if-error=3600
```

Inspect real behaviour (output shape illustrative):

```bash
curl -sI https://example.com/app.js | grep -iE 'cache-control|etag|age|vary|last-modified'
curl -sI -H 'If-None-Match: "v42"' https://example.com/   # expect HTTP/2 304
```

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Users see old HTML after deploy | long `max-age` on a mutable URL, so no revalidation until stale [@rfc9111] | `Cache-Control` and `Age` on the response |
| Another user's data appears | shared cache stored a personalised response without `private` or proper `Vary` | response headers; repeat request without cookies via CDN |
| Low CDN hit ratio | `Vary` on `Cookie`/`User-Agent`, or `no-store` | compare variants; CDN logs |
| Every request revalidates | `no-cache` or lifetime 0 with no validator | missing `ETag` means full 200s |
| Stale served for hours | `stale-if-error` / long `s-maxage` | `Age` header |
| ETag never matches across servers | per-node ETag generation (inode, timestamp) | compare ETags from each node (derived) |

## Trade-offs

- **Long TTL + hashed URLs** gives best performance but needs a build step that rewrites references.
- **no-cache + ETag** is always fresh but costs a round trip per use.
- **s-maxage > max-age** lets the CDN shield the origin while browsers stay current; purges become necessary.
- **stale-while-revalidate** hides origin latency at the cost of bounded staleness [@rfc5861].
- **Weak vs strong ETags:** weak survives re-compression; strong is required for range requests [@rfc9110].

## Troubleshooting

1. Fetch with `curl -sI` directly from the origin, then via the CDN, and diff headers.
2. Read `Cache-Control`, `Age`, `Vary`, validators; compute lifetime vs age.
3. Check the CDN's own status header (often `X-Cache`; name varies by vendor).
4. Repeat with and without `Cookie`/`Authorization` to detect leaks.
5. Test revalidation with `If-None-Match`; expect 304.

## Related topics

- [HTTP](topic:http): methods and headers.
- [CDN](topic:cdn): shared cache at the edge, purge and cache-key policy.
- [Proxies](topic:proxies): other shared caches.
- Defer: request directives, heuristics, cache-poisoning attacks.
