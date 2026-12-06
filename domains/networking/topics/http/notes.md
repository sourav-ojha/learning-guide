---
domain: networking
topic: http
type: notes
title: HTTP semantics
updated: 2026-11-30
word_budget: 900
references:
  - id: rfc9110
    title: "RFC 9110: HTTP Semantics"
    url: https://www.rfc-editor.org/rfc/rfc9110
    org: IETF
    author: R. Fielding (Ed.), M. Nottingham (Ed.), J. Reschke (Ed.)
    published: 2022-06
    accessed: 2026-11-30
    section: "5.3, 6, 7.2, 7.6.1, 8.6, 8.8.3, 9.2, 12.5, 13, 15"
    kind: spec
    anchors:
      - quote: "treat an unrecognized status code as being equivalent to the x00 status code of that class"
        supports: "Unknown status codes are treated as the x00 of their class"
      - quote: "An origin server MUST generate an Allow header field in a 405"
        supports: "405 must carry Allow"
      - quote: "fields that are only intended for the immediate recipient (\"hop-by-hop\") from those fields that are intended for all recipients on the chain"
        supports: "Some fields describe the message end to end; others apply only to one connection (hop-by-hop)"
      - quote: "A client SHOULD NOT automatically retry a request with a non-idempotent method unless it has some means to know that the request semantics are actually idempotent"
        supports: "A client should not auto-retry a non-idempotent request unless it knows the operation is idempotent or was never applied"
      - quote: "status codes 301 and 302 have been adjusted to allow a POST request to be redirected as GET"
        supports: "301/302 allow a client to rewrite POST to GET"
      - quote: "the user agent MUST NOT change the request method if it performs an automatic redirection to that URI"
        supports: "307 forbids changing the method on automatic redirection"
      - quote: "remove any header or trailer field(s) from the message with the same name as the connection- option, and then remove the Connection header field itself"
        supports: "Connection lists hop-by-hop field names; an intermediary must delete every field it names, then Connection itself, before forwarding"
      - quote: "An origin server SHOULD send an ETag for any selected representation for which detection of changes can be reasonably and consistently determined"
        supports: "Return an ETag on mutable resources so writes can be made conditional"
  - id: rfc9112
    title: "RFC 9112: HTTP/1.1"
    url: https://www.rfc-editor.org/rfc/rfc9112
    org: IETF
    author: R. Fielding (Ed.), M. Nottingham (Ed.), J. Reschke (Ed.)
    published: 2022-06
    accessed: 2026-11-30
    section: "3.2 Request Target; 6 Message Body; 9.3 Persistence; 11.2 Request Smuggling"
    kind: spec
    anchors:
      - quote: "Any response to a HEAD request and any response with a 1xx (Informational), 204 (No Content), or 304 (Not Modified) status code is always terminated"
        supports: "Responses to HEAD and 1xx, 204, 304 responses end at the first empty line after the header fields"
      - quote: "regardless of the header fields present in the message, and thus cannot contain a message body or trailer section"
        supports: "1xx, 204, 304 and HEAD responses never have a body, whatever the headers say"
      - quote: "the Transfer- Encoding overrides the Content- Length"
        supports: "HTTP/1.1 body length: Transfer-Encoding overrides Content-Length"
      - quote: "the server MUST close the connection after responding to such a request to avoid the potential attacks"
        supports: "A server may reject a request with both Content-Length and Transfer-Encoding and must close the connection after responding"
      - quote: "A server MUST respond with a 400 (Bad Request) status code to any HTTP/1.1 request message that lacks a Host header field"
        supports: "An HTTP/1.1 request without Host, or with more than one, must get 400"
  - id: rfc9113
    title: "RFC 9113: HTTP/2"
    url: https://www.rfc-editor.org/rfc/rfc9113
    anchors:
      - quote: "Field names MUST be converted to lowercase when constructing an HTTP/2 message"
        supports: "HTTP/2 field names must be lowercase"
      - quote: "or their messages will be treated by other HTTP/2 endpoints as malformed"
        supports: "connection-specific fields make an HTTP/2 message malformed"
      - quote: "The recipient of an HTTP/2 request MUST NOT use the Host header field to determine the target URI"
        supports: ":authority wins over Host in HTTP/2"
    org: IETF
    author: M. Thomson (Ed.), C. Benfield (Ed.)
    published: 2022-06
    accessed: 2026-11-30
    section: "8.1.1 Malformed Messages; 8.2.2 Connection-Specific Header Fields; 8.3.1 Request Pseudo-Header Fields"
    kind: spec
  - id: rfc9111
    title: "RFC 9111: HTTP Caching"
    url: https://www.rfc-editor.org/rfc/rfc9111
    anchors:
      - quote: "the cache MUST NOT use that stored response without revalidation unless all the presented request header fields nominated by that Vary field value match"
        supports: "Vary: cache must not use stored response without revalidation unless nominated request fields match"
      - quote: "intervening caches are required to invalidate stored responses to keep their contents up to date"
        supports: "unsafe methods such as PUT and DELETE require invalidation of stored responses"
      - quote: "A cache MUST invalidate the target URI"
        supports: "cache must invalidate the target URI on non-error response to unsafe method"
    org: IETF
    author: R. Fielding (Ed.), M. Nottingham (Ed.), J. Reschke (Ed.)
    published: 2022-06
    accessed: 2026-11-30
    section: "4.1 Calculating Cache Keys with the Vary Header Field; 4.4 Invalidating Stored Responses"
    kind: spec
  - id: rfc6585
    title: "RFC 6585: Additional HTTP Status Codes"
    url: https://www.rfc-editor.org/rfc/rfc6585
    anchors:
      - quote: "Responses with the 429 status code MUST NOT be stored by a cache"
        supports: "a 429 must not be stored by a cache"
      - quote: "MAY include a Retry-After header indicating how long to wait before making a new request"
        supports: "429 may carry Retry-After"
      - quote: "The 428 status code indicates that the origin server requires the request to be conditional"
        supports: "Require conditional requests on writes: 428 when the precondition header is absent"
    org: IETF
    author: M. Nottingham, R. Fielding
    published: 2012-04
    accessed: 2026-11-30
    section: "3. 428 Precondition Required; 4. 429 Too Many Requests"
    kind: spec
  - id: rfc5789
    title: "RFC 5789: PATCH Method for HTTP"
    url: https://www.rfc-editor.org/rfc/rfc5789
    org: IETF
    author: L. Dusseault, J. Snell
    published: 2010-03
    accessed: 2026-11-30
    section: "2. The PATCH Method"
    kind: spec
---

## Core ideas

- **Semantics are version-independent.** Methods, status codes and fields are defined once; HTTP/1.1, HTTP/2 and HTTP/3 serialise the same abstract message, so it can be relayed across versions unchanged in meaning [@rfc9110]. Wire formats: [HTTP versions](topic:http-versions).
- **Method properties are promises to machines.** Safe, idempotent and cacheable tell clients, proxies and caches what they may do without asking you: prefetch, retry, store [@rfc9110].
- **Status codes are instructions.** Generic software acts on the class and a handful of specific codes [@rfc9110].
- **Every hop is a separate connection.** Some fields describe the message end to end; others apply only to one connection and must not be forwarded [@rfc9110].
- **Validators make requests conditional.** An ETag plus `If-None-Match` saves bytes; plus `If-Match` it prevents lost updates [@rfc9110].
- **Framing is the security boundary.** If two hops disagree about where a message ends, the leftover bytes become someone else's request [@rfc9112].

## Key mechanisms

Method properties (§9.2 [@rfc9110]; PATCH from [@rfc5789]):

| Method | Safe | Idempotent | Notes |
|---|---|---|---|
| GET, HEAD | yes | yes | cacheable by default |
| OPTIONS, TRACE | yes | yes | not cacheable |
| PUT, DELETE | no | yes | successful response invalidates cached entries for the URI [@rfc9111] |
| POST | no | no | cacheable only with explicit freshness and matching `Content-Location` |
| PATCH | no | no | can be made idempotent with `If-Match` |

- **Retry licence:** an idempotent request may be repeated automatically when the connection fails before the response is read. A client should not auto-retry a non-idempotent request unless it knows the operation is idempotent or was never applied; a proxy must not [@rfc9110]. See [timeouts and retries](topic:timeouts-retries).
- **Redirects:** 301/302 allow a client to rewrite POST to GET; 307/308 forbid changing the method; 303 means "GET the result over there" [@rfc9110].
- **Preconditions** are evaluated in a fixed order: `If-Match`, then `If-Unmodified-Since`, then `If-None-Match`, then `If-Modified-Since`. Failure gives 412, except a failed `If-None-Match`/`If-Modified-Since` on GET/HEAD gives 304 [@rfc9110].
- **`Connection`** lists hop-by-hop field names; an intermediary must delete every field it names, then `Connection` itself, before forwarding [@rfc9110]. HTTP/2 forbids these fields outright; a message carrying them is malformed [@rfc9113].
- **HTTP/1.1 body length:** `Transfer-Encoding` overrides `Content-Length`; a server may reject a request with both and must close the connection after responding; a forwarder must strip `Content-Length` first [@rfc9112].
- **`Vary`** names the request fields that selected the representation; a cache must not use the stored response without revalidation unless the request values for those fields match [@rfc9111].

## Facts worth remembering

- Valid status codes are 100 to 599; an unrecognised code is treated as the `x00` of its class [@rfc9110].
- Field names are case-insensitive [@rfc9110]; HTTP/2 requires them lowercase on the wire [@rfc9113].
- Same-named field lines may be merged with commas, in order. `Set-Cookie` is the exception and cannot be merged [@rfc9110].
- An HTTP/1.1 request without `Host`, or with more than one, must get 400 [@rfc9112]. In HTTP/2 `:authority` wins over `Host` [@rfc9113].
- 401 must carry `WWW-Authenticate`; 405 must carry `Allow` [@rfc9110].
- `Retry-After` is either an HTTP-date or a number of seconds [@rfc9110]. 429 may carry it, and a 429 must not be stored by a cache [@rfc6585].
- `If-Match` uses strong comparison; `If-None-Match` uses weak comparison [@rfc9110].
- 1xx, 204 and 304 responses, and any response to HEAD, never have a body regardless of headers [@rfc9112].
- 301, 308, 404 and 410 may be cached heuristically, without `Cache-Control` [@rfc9110].

## Common misconceptions

- **"Idempotent means the same response every time."** It means the same intended effect on the server; a second DELETE may return 404 and the method is still idempotent [@rfc9110].
- **"Safe means no side effects."** It means the client did not request a state change; logging and counters are fine [@rfc9110].
- **"401 means not allowed."** 401 means no valid credentials, try authenticating; 403 means the server refuses, and repeating with the same credentials is pointless [@rfc9110].
- **"302 keeps my POST a POST."** Clients may switch to GET; use 307 or 308 to forbid it [@rfc9110].
- **"502 means the backend returned an error."** 502 means the gateway got an invalid response from the server behind it [@rfc9110].
- **"`Content-Encoding` and `Transfer-Encoding` are the same thing."** `Content-Encoding` is a property of the representation and travels end to end; `Transfer-Encoding` is a property of one HTTP/1.1 message and any hop may add or remove it [@rfc9110] [@rfc9112].

## Practical implications

- Never put a state change behind GET: crawlers, prefetchers and retrying clients will call it [@rfc9110].
- Make every write idempotent by method (PUT, DELETE) or conditional; some client will replay it.
- Return an `ETag` on mutable resources and require `If-Match` on writes (428 when absent, 412 when stale) [@rfc6585] [@rfc9110].
- Send `Vary: Accept-Encoding` on negotiated responses, or a cache may hand gzip to a client that cannot decode it. See [HTTP caching](topic:http-caching).
- Reject ambiguous framing at the edge: conflicting `Content-Length` values, or `Content-Length` with `Transfer-Encoding` [@rfc9112].

## Terminology

- **Target URI**: the absolute URI a request is aimed at, reconstructed by the server from the request line and `Host`, or from HTTP/2 pseudo-headers.
- **Content**: the body bytes after transfer framing is removed.
- **Representation**: one concrete form of a resource's state.
- **Validator**: `ETag` or `Last-Modified`, used to test whether a representation changed.
- **Gateway**: a reverse proxy; acts as the origin to clients and forwards inbound. More in [proxies](topic:proxies).
