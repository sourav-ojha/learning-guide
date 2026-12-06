---
domain: networking
topic: http-caching
type: notes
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
      - quote: 'When presented with a request, a cache MUST NOT reuse a stored response unless'
        supports: 'reuse needs a matching URI and method, matching Vary-nominated request headers, and a fresh, stale-allowed or validated response'
      - quote: 'request header fields nominated by the stored response (if any) match those presented'
        supports: 'headers named by Vary must match the stored request'
      - quote: 'A shared cache MUST NOT use a cached response to a request with an Authorization header field'
        supports: 'a shared cache must not reuse a response to an Authorization request unless a Cache-Control directive allows it'
      - quote: 'unless the response contains a Cache-Control field with a response directive'
        supports: 'the exception depends on a response directive allowing shared-cache storage'
      - quote: 'also permits a shared cache to reuse a response to a request containing an Authorization header field'
        supports: 'must-revalidate and s-maxage permit shared-cache reuse for Authorization requests'
      - quote: 'public permits a shared cache to reuse a response to a request containing an Authorization header field'
        supports: 'public permits shared-cache reuse for Authorization requests'
      - quote: 'A stored response with a Vary header field value containing a member "*" always fails to match.'
        supports: 'Vary: * never matches a request'
      - quote: 'A typical setting of this fraction might be 10%.'
        supports: '10% heuristic fraction is typical, not mandated'
      - quote: 'This directive is not a reliable or sufficient mechanism for ensuring privacy.'
        supports: 'no-store is not a reliable privacy mechanism'
      - quote: 'A cache MUST invalidate the target URI'
        supports: 'a cache must invalidate the target URI on a non-error response to an unsafe method'
      - quote: 'A cache MUST NOT use heuristics to determine freshness when an explicit expiration time is present in the stored response.'
        supports: 'heuristic freshness must not be used when an explicit expiration time exists'
      - quote: "the stored response does not contain the no-cache directive"
        supports: "no-cache: a stored response may be stored but must be successfully validated before reuse"
      - quote: "the no-store cache directive is not present in the response"
        supports: "no-store: a response carrying it must not be stored"
      - quote: "the private response directive is either not present or allows a shared cache to store a modified response"
        supports: "private: a shared cache must not store the response"
      - quote: "The public response directive indicates that a cache MAY store the response even if it would otherwise be prohibited"
        supports: "public explicitly marks the response cacheable"
      - quote: "intervening caches are required to invalidate stored responses to keep their contents up to date"
        supports: "A non-error response to an unsafe method (PUT, POST, DELETE) requires caches on the request path to invalidate the target URI"
  - id: rfc9110
    title: "RFC 9110: HTTP Semantics"
    url: https://www.rfc-editor.org/rfc/rfc9110
    org: IETF
    accessed: 2026-12-02
    section: "8.8.1 Weak versus Strong; 8.8.2 Last-Modified; 8.8.3 ETag; 12.5.5 Vary; 15.4.5 304 Not Modified"
    kind: spec
    anchors:
      - quote: 'The server generating a 304 response MUST generate any of the following header fields that would have been sent in a 200 (OK) response'
        supports: 'a 304 must carry the Cache-Control, Expires, ETag, Vary, Date and Content-Location fields a 200 would have had'
      - quote: "The server generating a 304 response MUST generate any of the following header fields that would have been sent in a 200 (OK) response to the same request"
        supports: "A 304 must repeat Content-Location, Date, ETag, Vary, Cache-Control and Expires if they would have been sent in a 200"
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
---

## Core ideas

- A response is reusable only if it is storable, the request matches the stored one (method, URI, headers named by `Vary`), and it is fresh, allowed to be served stale, or successfully validated [@rfc9111].
- Freshness is explicit (`s-maxage`, `max-age`, `Expires`) or heuristic; explicit always wins [@rfc9111].
- Validation turns a stale entry into a cheap 304 using `ETag` or `Last-Modified` [@rfc9111][@rfc9110].
- Shared caches (CDN, proxy) and private caches (browser) follow different rules; `private` and `s-maxage` target them separately [@rfc9111].
- Best invalidation is not invalidating: put a version in the URL and mark it `immutable` [@rfc8246].

## Key mechanisms

- Lifetime precedence: `s-maxage` (shared only), then `max-age`, then `Expires` minus `Date`, else heuristic [@rfc9111].
- `response_is_fresh = freshness_lifetime > current_age`; `Age` header reports time in caches [@rfc9111].
- Revalidation: send `If-None-Match` / `If-Modified-Since`; a 304 updates the stored entry [@rfc9111].
- A non-error (2xx/3xx) response to an unsafe method (e.g. PUT, POST, DELETE) requires the cache to invalidate the target URI; only caches on that request path see it [@rfc9111].

## Facts worth remembering

- `no-cache`: may store, must validate before every reuse. `no-store`: do not store at all [@rfc9111].
- `private`: shared caches must not store it. `public`: explicitly cacheable [@rfc9111].
- Heuristic freshness, when only `Last-Modified` exists, is a fraction of its age; 10% is typical (not mandated) [@rfc9111].
- A shared cache must not reuse a response to an `Authorization` request unless it has `must-revalidate`, `public` or `s-maxage` [@rfc9111].
- `Vary: *` always fails to match, so a cache cannot satisfy a request from such a response; the request is typically forwarded to the origin [@rfc9111].
- ETag is strong unless prefixed `W/` [@rfc9110].
- `stale-while-revalidate` and `stale-if-error` are RFC 5861 extensions, not in RFC 9111 [@rfc5861].

## Common misconceptions

- "no-cache means don't cache": it means validate before reuse; `no-store` forbids storage [@rfc9111].
- "no-store makes it private/secure": the RFC says it is not a reliable privacy mechanism [@rfc9111].
- "`max-age` applies the same everywhere": `s-maxage` overrides it in shared caches [@rfc9111].

## Practical implications

- Static assets: content-hashed URL + `max-age=31536000, immutable` [@rfc8246].
- HTML and APIs: short or zero freshness plus validators.
- Anything per-user: `private` (or `no-store`), and never put it behind a CDN rule that ignores `Vary`/`Cookie` (derived).
- A 304 must repeat `Cache-Control`, `ETag`, `Vary` etc. if they would have been sent in a 200 [@rfc9110].

## Terminology

- Shared / private cache: CDN or proxy serving many users / one user's browser.
- Validator: ETag or Last-Modified, used for conditional requests.
- Cache key: method plus target URI, extended by `Vary` headers [@rfc9111].
- Stale: age exceeds freshness lifetime; reusable only with validation or explicit permission.
