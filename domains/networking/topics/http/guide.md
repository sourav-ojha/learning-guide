---
domain: networking
topic: http
type: guide
title: HTTP semantics
updated: 2026-12-05
word_budget: 3200
references:
  - id: rfc9110
    title: "RFC 9110: HTTP Semantics"
    url: https://www.rfc-editor.org/rfc/rfc9110
    org: IETF
    author: R. Fielding (Ed.), M. Nottingham (Ed.), J. Reschke (Ed.)
    published: 2022-06
    accessed: 2026-11-30
    section: "1.2, 3.7, 5.3, 6, 7, 8.4, 8.6, 8.8, 9.2, 9.3, 10.2.3, 12.5, 13, 15"
    kind: spec
    anchors:
      - quote: "A proxy MUST NOT automatically retry non-idempotent requests"
        supports: "Proxies must never auto-retry non-idempotent requests"
      - quote: "A server generating a 401 (Unauthorized) response MUST send a"
        supports: "A 401 response must carry a WWW-Authenticate challenge"
  - id: rfc9112
    title: "RFC 9112: HTTP/1.1"
    url: https://www.rfc-editor.org/rfc/rfc9112
    org: IETF
    author: R. Fielding (Ed.), M. Nottingham (Ed.), J. Reschke (Ed.)
    published: 2022-06
    accessed: 2026-11-30
    section: "3.2 Request Target; 3.3 Reconstructing the Target URI; 6 Message Body; 8 Handling Incomplete Messages; 9.3 Persistence; 9.5 Failures and Timeouts; 11.2 Request Smuggling"
    kind: spec
    anchors:
      - quote: "A client MUST send a Host header field ( Section 7.2 of [ HTTP ] ) in all HTTP/1.1 request messages."
        supports: "A client must send Host on every HTTP/1.1 request"
      - quote: "A server MUST respond with a 400 (Bad Request) status code to any HTTP/1.1 request message that lacks a Host header field"
        supports: "HTTP/1.1 request without Host must get 400"
      - quote: "and to any request message that contains more than one Host header field line"
        supports: "A request with more than one Host field line must also get 400"
      - quote: "the server MUST close the connection after responding to such a request"
        supports: "Server must close the connection after a request with both Content-Length and Transfer-Encoding"
  - id: rfc9113
    title: "RFC 9113: HTTP/2"
    url: https://www.rfc-editor.org/rfc/rfc9113
    org: IETF
    author: M. Thomson (Ed.), C. Benfield (Ed.)
    published: 2022-06
    accessed: 2026-11-30
    section: "8.1.1 Malformed Messages; 8.2.2 Connection-Specific Header Fields; 8.3.1 Request Pseudo-Header Fields"
    kind: spec
    anchors:
      - quote: "An endpoint MUST NOT generate an HTTP/2 message containing"
        supports: "HTTP/2 messages with Connection-specific fields are malformed"
      - quote: "Any message containing connection- specific header fields MUST be treated as malformed"
        supports: "A message with connection-specific fields is malformed"
      - quote: "The only exception to this is the TE header field, which MAY be present in an HTTP/2 request"
        supports: "TE is the sole exception (value trailers only)"
      - quote: "A request or response is also malformed if the value of a content-length header field does not equal the sum of the DATA frame payload lengths"
        supports: "HTTP/2 content-length that disagrees with the DATA frames is malformed"
  - id: rfc9114
    title: "RFC 9114: HTTP/3"
    url: https://www.rfc-editor.org/rfc/rfc9114
    org: IETF
    author: M. Bishop (Ed.)
    published: 2022-06
    accessed: 2026-11-30
    section: "4.2 HTTP Fields"
    kind: spec
  - id: rfc9111
    title: "RFC 9111: HTTP Caching"
    url: https://www.rfc-editor.org/rfc/rfc9111
    org: IETF
    author: R. Fielding (Ed.), M. Nottingham (Ed.), J. Reschke (Ed.)
    published: 2022-06
    accessed: 2026-11-30
    section: "4.1 Calculating Cache Keys with the Vary Header Field; 4.4 Invalidating Stored Responses"
    kind: spec
    anchors:
      - quote: "the cache MUST NOT use that stored response without revalidation unless all the presented request header fields nominated by that Vary field value match"
        supports: "A cache must not reuse a stored response when Vary-nominated request fields differ"
  - id: rfc6585
    title: "RFC 6585: Additional HTTP Status Codes"
    url: https://www.rfc-editor.org/rfc/rfc6585
    org: IETF
    author: M. Nottingham, R. Fielding
    published: 2012-04
    accessed: 2026-11-30
    section: "3. 428 Precondition Required; 4. 429 Too Many Requests"
    kind: spec
    anchors:
      - quote: "Responses with the 429 status code MUST NOT be stored by a cache"
        supports: "429 responses must not be cached"
  - id: rfc5789
    title: "RFC 5789: PATCH Method for HTTP"
    url: https://www.rfc-editor.org/rfc/rfc5789
    org: IETF
    author: L. Dusseault, J. Snell
    published: 2010-03
    accessed: 2026-11-30
    section: "2. The PATCH Method"
    kind: spec
    anchors:
      - quote: "PATCH is neither safe nor idempotent"
        supports: "PATCH is not idempotent by default"
  - id: rfc9457
    title: "RFC 9457: Problem Details for HTTP APIs"
    url: https://www.rfc-editor.org/rfc/rfc9457
    org: IETF
    author: M. Nottingham, E. Wilde, S. Dalal
    published: 2023-07
    accessed: 2026-11-30
    section: "3. The Problem Details JSON Object"
    kind: spec
    anchors:
      - quote: "Generators MUST use the same status code in the actual HTTP response"
        supports: "Problem details status member must match the real HTTP status"
  - id: curl-manpage
    title: "curl.1 the man page"
    url: https://curl.se/docs/manpage.html
    org: curl project
    accessed: 2026-11-30
    section: "-L/--location, --post301, --retry, -v/--verbose"
    kind: official-docs
    anchors:
      - quote: "Transient error means either: a timeout, an FTP 4xx response code or an HTTP 408, 429, 500, 502, 503, 504, 522 or 524 response code"
        supports: "curl --retry treats 408, 429, 500, 502, 503, 504 (also 522, 524) as transient"
      - quote: "curl complies with the Retry-After: response header if one was present to know when to issue the next retry"
        supports: "curl --retry honours Retry-After (added in 7.66.0)"
      - quote: "18 Partial file. Only a part of the file was transferred"
        supports: "curl exit code 18 means partial transfer"
  - id: aws-alb-troubleshooting
    title: "Troubleshoot your Application Load Balancers"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-troubleshooting.html
    org: Amazon Web Services
    accessed: 2026-11-30
    section: "The load balancer generates an HTTP error"
    kind: official-docs
    anchors:
      - quote: "Check whether the keep-alive duration of the target is shorter than the idle timeout value of the load balancer"
        supports: "ALB 502 cause: target keep-alive shorter than LB idle timeout"
      - quote: "The target returns a content-length header that is larger than the entity body. The load balancer timed out waiting for the missing bytes."
        supports: "ALB 504 cause (listed under HTTP 504: Gateway timeout): Content-Length larger than the body, so the LB times out waiting for the missing bytes"
---

## Why it matters

Between your client code and your handler sits software you did not write: a browser or SDK, a CDN, a load balancer, a reverse proxy. None of it reads your API documentation. It acts on the method, the status code and a few header fields, with the meanings fixed by RFC 9110 [@rfc9110]. When your API contradicts those meanings, that software does the "wrong" thing correctly: a retry duplicates an order, a redirect turns a POST into a GET, a cache serves one user's variant to another, a load balancer returns 502 for a healthy backend.

## The 80/20

- Intermediaries act on the method, the status code and a few fields, with meanings fixed by RFC 9110 [@rfc9110].
- A proxy must not automatically retry a non-idempotent request [@rfc9110], so whether a method is idempotent decides what an intermediary may repeat for you.
- 301 and 302 allow the client to change POST to GET; 307 and 308 preserve the method [@rfc9110].
- 502, 503 and 504 are statements about a chain of servers: invalid response from the inbound server, server cannot handle the request now, and no response in time [@rfc9110].
- `Vary` lists the request fields that chose the representation, and a cache must not reuse a stored response whose values for them differ [@rfc9111].

Defer: TRACE, CONNECT, OPTIONS, range requests, `Accept-Language`, `Expect: 100-continue`, authentication schemes, and rarely used status codes.

## How it works

### Semantics versus wire format

| Layer | Defined in | Contains |
|---|---|---|
| Semantics | RFC 9110 | methods, status codes, fields, content, conditional requests, negotiation |
| Caching | RFC 9111 | storage and reuse of responses |
| Wire format | RFC 9112 (HTTP/1.1), RFC 9113 (HTTP/2), RFC 9114 (HTTP/3) | framing, connection management, field encoding |

The semantics were separated from the HTTP/1.1 syntax so each version can evolve its wire format independently, and RFC 9110 defines an abstract message that can be relayed through different versions without changing meaning [@rfc9110]. A typical path does exactly that: browser to CDN over HTTP/3, CDN to load balancer over HTTP/2, load balancer to your Node process over HTTP/1.1. Semantics must survive each translation; wire details must not leak across one. Wire formats: [HTTP versions](topic:http-versions).

### The message model

An abstract message has four parts [@rfc9110]:

```
control data   request: method, target, version / response: status
headers        name/value fields needed before the content
content        a possibly unbounded byte stream
trailers       fields only known after the content was produced
```

**Target URI.** A client resolves what it wants to an absolute URI, drops the fragment, and sends enough components for the server to rebuild it [@rfc9110]. In HTTP/1.1 those components are the request-target (usually just path and query) plus the `Host` field. A client must send `Host` on every HTTP/1.1 request, and a server must answer 400 if it is missing or appears more than once [@rfc9112]. In HTTP/2 the same information is carried as the pseudo-headers `:method`, `:scheme`, `:authority` and `:path`; a recipient must not use `Host` to determine the target when `:authority` is present, and an intermediary generating an HTTP/1.1 request must set `Host` from `:authority` [@rfc9113].

The server reconstructs the scheme from its configuration or from a trusted gateway; otherwise from whether the connection it received was secured [@rfc9112]. Behind a load balancer that terminates TLS, your process receives plain HTTP, so without configuration it builds `http://` URLs for redirects and links. The forwarding headers that fix this belong to [proxies](topic:proxies).

**Fields.** Names are case-insensitive. Several field lines with the same name are equivalent to one line with the values joined by commas, in order, and a proxy must not reorder them. `Set-Cookie` is the known exception: it cannot be joined and must be handled as a special case [@rfc9110].

**Content** is the body after any transfer framing has been removed; chunk sizes are not part of it [@rfc9110].

**Trailers** exist only where the framing supports them (chunked coding in HTTP/1.1, the final header block of a stream in HTTP/2 and HTTP/3). A sender may only put a field in trailers if that field's definition allows it, intermediaries often discard them, and a server should not put anything there that the client must receive [@rfc9110].

### Methods and what their properties license

Properties are defined in RFC 9110 section 9.2 [@rfc9110]; PATCH is defined separately [@rfc5789].

| Method | Safe | Idempotent | Response cacheable |
|---|---|---|---|
| GET, HEAD | yes | yes | yes |
| OPTIONS, TRACE | yes | yes | no |
| PUT | no | yes | no |
| DELETE | no | yes | no |
| POST | no | no | only with explicit freshness and a matching `Content-Location` |
| PATCH | no | no | same condition as POST |

- **Safe** means the client is not asking for a state change, so crawlers and prefetchers can issue such requests freely. A resource that performs an unsafe action from URL parameters must refuse it when the method is safe [@rfc9110].
- **Idempotent** means the intended effect of N identical requests equals that of one. This is the property that licenses automatic retry: if the connection dies before the response is read, the client can reconnect and send the request again, knowing the outcome is the same even if the first attempt succeeded. The response may differ [@rfc9110].
- For non-idempotent methods a client should not retry automatically unless it knows the operation is in fact idempotent or can tell the original was never applied, and a proxy must not retry them at all. Some clients nevertheless retry a POST when the connection closes before any response bytes arrive [@rfc9110].
- **Cacheable** means a cache may store the response and reuse it. Most caches implement this only for GET and HEAD [@rfc9110]. A successful response to an unsafe method makes caches invalidate what they hold for that URI [@rfc9111].

PUT replaces the target's state with the enclosed representation; POST hands content to the resource to process; PATCH applies a set of changes atomically [@rfc9110] [@rfc5789]. A body on GET or DELETE has no defined meaning, and some implementations reject such requests as a possible smuggling attempt [@rfc9110].

### Status codes: the decisions that matter

A client must treat an unknown code as the `x00` of its class [@rfc9110], so choose specific codes by what generic software does with them.

**Redirects.** 301 and 302 allow the client to change POST to GET, a concession to what early browsers did. 307 and 308 are their method-preserving equivalents. 303 means the result is available elsewhere, fetch it with GET [@rfc9110].

| | May rewrite POST to GET | Method preserved |
|---|---|---|
| Permanent | 301 | 308 |
| Temporary | 302 | 307 |

When following a redirect automatically, a client should regenerate the fields it added itself (`Host`, cache validators, its own `Authorization` and `Cookie`) and consider removing caller-supplied `Authorization` and `Cookie` [@rfc9110]. 301 and 308 are heuristically cacheable, so a mistaken one can persist in clients [@rfc9110].

**401 versus 403.** 401 means the request lacks valid credentials and must include a `WWW-Authenticate` challenge; clients respond by authenticating or refreshing a token. 403 means the request was understood and refused; the client should not repeat it with the same credentials. A server may answer 404 instead of 403 to hide that the resource exists [@rfc9110].

**404 versus 410.** 404 says nothing about permanence. 410 says the resource is gone and likely to stay gone, so links should be removed. Both are heuristically cacheable [@rfc9110].

**409, 412, 422, 428.**

| Code | Meaning | Client reaction |
|---|---|---|
| 400 | malformed syntax or framing | fix the request [@rfc9110] |
| 409 | conflicts with the current state of the resource | resolve and resubmit [@rfc9110] |
| 412 | a precondition the client sent evaluated false | re-read, reapply, retry [@rfc9110] |
| 422 | media type and syntax fine, instructions cannot be processed | fix the data [@rfc9110] |
| 428 | server requires the request to be conditional | resend with `If-Match` [@rfc6585] |

**429 and Retry-After.** 429 means this user sent too many requests in a period; it may include `Retry-After`, and caches must not store it [@rfc6585]. `Retry-After` is an HTTP-date or a count of seconds, and on 503 it states how long the service is expected to be unavailable [@rfc9110]. Use 429 when the limit is per caller and 503 when the server as a whole is overloaded or in maintenance. Backoff policy: [timeouts and retries](topic:timeouts-retries).

**502, 503, 504.** These are statements about a chain of servers. A gateway (reverse proxy) acts as the origin toward clients and forwards requests inbound [@rfc9110].

- 502: the gateway received an invalid response from the inbound server [@rfc9110].
- 504: the gateway did not get a response in time from the server it needed [@rfc9110].
- 503: the responding server itself cannot handle the request right now [@rfc9110].

One implementation: an AWS Application Load Balancer returns 502 when the target refuses or resets the connection (including during connection setup), closes it while a request is outstanding, or sends a malformed response; 503 when the target group has no registered targets; and 504 when connecting to the target times out or the target does not respond before the idle timeout [@aws-alb-troubleshooting]. A well-formed 500 from your application is forwarded as a 500.

**Error bodies.** RFC 9457 defines `application/problem+json` with members `type`, `title`, `status`, `detail` and `instance`. The `status` member is advisory and must match the real status code, because generic software only looks at the latter [@rfc9457].

### Conditional requests

A validator identifies a version of a representation. `ETag` is an opaque quoted string, optionally prefixed `W/` to mark it weak. A strong validator changes whenever the bytes a GET would return change, and is unique across all representations of that resource, so the gzip and identity variants need different strong ETags [@rfc9110].

Two uses [@rfc9110]:

- **Revalidation.** `If-None-Match: "v7"` on a GET returns 304 with no body if the tag still matches. Weak comparison is used.
- **Lost-update prevention.** `If-Match: "v7"` on PUT, PATCH or DELETE applies the method only if the current tag is still `"v7"`, otherwise 412. Strong comparison is required. `If-None-Match: *` on a PUT means "create only if nothing exists".

A server must evaluate preconditions after its normal checks and just before performing the method, in the order `If-Match`, `If-Unmodified-Since`, `If-None-Match`, `If-Modified-Since`. The date-based fields are ignored when the corresponding ETag field is present [@rfc9110]. HTTP only carries the token: the check and the write must be atomic in your storage layer.

### Content negotiation: Accept, Accept-Encoding, Vary

`Accept` lists media types the client prefers; `Accept-Encoding` lists acceptable content codings. Each item may carry a weight `q` from 0 to 1; the default is 1 and 0 means not acceptable [@rfc9110]. If no listed coding is available the server should respond without one. A server may answer 406 when nothing acceptable exists, and 415 when the request's own `Content-Type` or `Content-Encoding` is unsupported [@rfc9110].

`Content-Encoding` is a property of the representation and travels end to end. `Transfer-Encoding` is a property of a single HTTP/1.1 message and may be added or removed by any hop [@rfc9110] [@rfc9112].

`Vary` lists the request fields that influenced which representation was chosen. A cache must not reuse the stored response for a request whose values for those fields do not match the original's [@rfc9111]. Details: [HTTP caching](topic:http-caching).

### Hop-by-hop and end-to-end fields

```
UA ====== CDN ====== LB ====== app
   conn 1     conn 2     conn 3
```

Each `=====` is an independent connection, possibly a different HTTP version. End-to-end fields describe the message and are forwarded. Hop-by-hop fields describe one connection. The `Connection` field declares them: an intermediary must remove every field named in `Connection`, then `Connection` itself, before forwarding. It should also remove `Keep-Alive`, `TE`, `Transfer-Encoding`, `Upgrade` and `Proxy-Connection` whether or not they are listed. An end-to-end field such as `Cache-Control` must never be named in `Connection` [@rfc9110].

In HTTP/1.1, connections persist by default and `Connection: close` ends that after the current response [@rfc9112]. HTTP/2 and HTTP/3 do not use `Connection`: a message containing connection-specific fields is malformed, with the sole exception of `TE: trailers` [@rfc9113] [@rfc9114]. Connection reuse and idle timeouts: [connection management](topic:connection-management).

### Message framing in HTTP/1.1

HTTP/1.1 has no frames; the receiver finds the end of a body from the headers. Simplified from RFC 9112 section 6.3 [@rfc9112]:

1. No body for responses to HEAD and for 1xx, 204 and 304, whatever the headers say.
2. `Transfer-Encoding` with `chunked` last: read chunks until the zero-length chunk.
3. Otherwise a valid `Content-Length`: read exactly that many bytes. Fewer bytes before close means the message is incomplete.
4. Neither, on a request: no body. Neither, on a response: read until the connection closes.

If both fields are present, `Transfer-Encoding` wins; the server may reject the request and must close the connection afterwards, and an intermediary that forwards it must first remove `Content-Length` [@rfc9112].

Request smuggling exploits recipients that parse the same bytes differently [@rfc9112]. Illustrative case, where the front end honours `Content-Length` and the back end honours `Transfer-Encoding`:

```
POST / HTTP/1.1
Host: shop.example
Content-Length: 30
Transfer-Encoding: chunked

0

GET /admin HTTP/1.1
X: y
```

The front end forwards 30 bytes as one body. The back end stops at the `0` chunk and treats `GET /admin ...` as the start of the next request on that reused connection, bypassing the front end's access rules. HTTP/2 does not use `Content-Length` for framing, but a wrong value still matters when a hop downgrades the message to HTTP/1.1 [@rfc9110], which is why HTTP/2 treats a `content-length` that disagrees with the DATA frames as malformed [@rfc9113].

## Practical examples

### Reading `curl -v`

Captured with curl 8.7.1 on 2026-11-29; TLS lines and two vendor headers removed. `>` marks header lines curl sent, `<` lines it received, `*` curl's own commentary [@curl-manpage].

```
$ curl -sv --http1.1 --compressed -o /dev/null https://example.com/
* Connected to example.com (104.20.23.154) port 443
* ALPN: server accepted http/1.1
> GET / HTTP/1.1                        (1)
> Host: example.com                     (2)
> User-Agent: curl/8.7.1
> Accept: */*                           (3)
> Accept-Encoding: deflate, gzip        (3)
>
< HTTP/1.1 200 OK
< Date: Sun, 29 Nov 2026 19:17:08 GMT
< Content-Type: text/html; charset=utf-8
< Transfer-Encoding: chunked            (4)
< Connection: keep-alive                (5)
< Server: cloudflare
< last-modified: Wed, 25 Nov 2026 23:44:53 GMT   (6)
< allow: GET, HEAD
< Age: 8960                             (7)
< Content-Encoding: gzip                (8)
<
* Connection #0 to host example.com left intact
```

1. Control data: method, request-target in origin form, version.
2. The authority part of the target URI. Without `--http1.1` curl negotiates HTTP/2 and prints `GET / HTTP/2`; on the wire the authority then travels as `:authority` [@rfc9113].
3. Negotiation; `--compressed` added `Accept-Encoding`.
4. Framing for this hop only: no `Content-Length`, the body ends at the zero-length chunk.
5. Hop-by-hop. Says nothing about the connection between the CDN and its origin.
6. A validator. Mixed-case and lowercase names are equivalent.
7. Answered by a cache; see [HTTP caching](topic:http-caching).
8. End-to-end: the representation is gzip-coded. The same request over HTTP/2 has no `transfer-encoding` or `connection` lines.

Revalidating with the validator from (6), same capture session:

```
$ curl -sv --http1.1 -o /dev/null \
    -H 'If-Modified-Since: Wed, 25 Nov 2026 23:44:53 GMT' https://example.com/
> GET / HTTP/1.1
> If-Modified-Since: Wed, 25 Nov 2026 23:44:53 GMT
< HTTP/1.1 304 Not Modified
< last-modified: Wed, 25 Nov 2026 23:44:53 GMT
< etag: "6b0772f5-241"
```

No body follows a 304 regardless of headers [@rfc9112].

### Optimistic concurrency

Illustrative exchange; the API is hypothetical.

```
GET /carts/42            ->  200, ETag: "v7"

PUT /carts/42            ->  204, ETag: "v8"      first writer
If-Match: "v7"

PUT /carts/42            ->  412                  second writer, stale
If-Match: "v7"

PUT /carts/42            ->  428                  no precondition sent
```

The second writer re-reads, reapplies its change and retries. A 204 response to PUT that carries an `ETag` gives the tag of the new representation [@rfc9110].

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| POST arrives as GET with no body; handler returns 404 or 405 | A 301 or 302 on the path (HTTP to HTTPS, trailing slash) and the client rewrote the method [@rfc9110] | `curl -v -L -d x=1 URL`: curl switches to GET after 301, 302, 303 and keeps the method for other 3xx [@curl-manpage] |
| Duplicate orders or emails without any user double-click | A non-idempotent request was retried after a timeout or a closed connection. A server may close an idle connection just as the client starts sending on it [@rfc9112] | Two requests with identical bodies in access logs, the first with no response delivered |
| Edits silently overwritten | Unconditional PUT or PATCH from two clients (lost update) [@rfc9110] | Write requests in logs carry no `If-Match` |
| Client receives gzip it cannot decode, or the wrong language or format | A negotiated response was cached without `Vary` [@rfc9111] | Request with and without `Accept-Encoding`; compare `Content-Encoding` and `Vary` |
| Intermittent 502 at low traffic, application logs clean | Backend closed a kept-alive connection that the load balancer then reused; ALB documentation says to check that target keep-alive is not shorter than the load balancer idle timeout [@aws-alb-troubleshooting] | 502 counted as load-balancer generated, no matching request in application logs |
| 504, or a response that hangs then fails | `Content-Length` larger than the body actually sent; the receiver waits for bytes that never come [@rfc9112] [@aws-alb-troubleshooting] | Fetch the target directly with curl; exit code 18 means only part of the declared body arrived [@curl-manpage] |
| Stream reset or protocol error only over HTTP/2 | Application set `Connection`, `Keep-Alive` or `Transfer-Encoding`; HTTP/2 treats such messages as malformed [@rfc9113] | Works with `curl --http1.1`, fails with `--http2` |
| Requests bypass edge access rules | Front end and back end disagree on framing (smuggling) [@rfc9112] | Requests containing both `Content-Length` and `Transfer-Encoding` in edge logs |

## Trade-offs

- **PUT, POST or PATCH for updates.** PUT is idempotent and so retry-safe, but the client must send the whole representation. PATCH sends less and is not idempotent in general, though it can be issued so that it is, and conditional requests such as `If-Match` help prevent collisions [@rfc5789]. POST to create needs a deduplication scheme of your own, since HTTP gives it no retry safety [@rfc9110].
- **Requiring `If-Match` on writes.** Eliminates lost updates and makes retries harmless; costs a read before every write and a 412 handling path in every client. 428 makes the requirement explicit [@rfc6585].
- **301/308 versus 302/307.** Permanent redirects are cached and hard to retract; use temporary ones until the move is certain. Prefer 307/308 for API endpoints so methods and bodies survive [@rfc9110].
- **`Vary` breadth.** Each listed field splits the cache. The specification allows omitting `Vary` when the variance matters less than its cost to caching [@rfc9110].
- **`Content-Length` versus chunked request bodies.** Chunked allows streaming; some gateways answer 411, so send `Content-Length` when the size is known [@rfc9112].

## Troubleshooting

1. **Reproduce with `curl -sv`**. Confirm method, `Host` and status line. Add `-L` only after reading the first response, so a redirect is visible.
2. **Find which hop produced the response.** `Server` and vendor headers usually identify the generator, and `Via`, when present, lists the intermediaries a message passed through [@rfc9110]. For a 5xx behind a load balancer, check whether its metrics count it as load-balancer generated or target generated [@aws-alb-troubleshooting]. A load-balancer 502 or 504 with nothing in your application log points at the inbound connection, not your handler.
3. **Pin the protocol.** Compare `--http1.1` and `--http2`. A difference points at connection-specific fields or framing rather than application logic [@rfc9113].
4. **Check framing.** Exactly one of `Content-Length` or `Transfer-Encoding: chunked` should be present on an HTTP/1.1 response with a body [@rfc9112]. If curl exits with code 18 (partial file), compare the declared and received sizes [@curl-manpage].
5. **For "it worked once"**: suspect caching or retries. Compare `ETag` and `Vary` across requests with different `Accept-Encoding`; search logs for the same request twice.
6. **For auth loops**: 401 must carry `WWW-Authenticate`; check whether a redirect to another host dropped `Authorization` [@rfc9110]. curl sends credentials only to the initial host unless told otherwise [@curl-manpage].
7. **For rate limiting**: read `Retry-After` on 429 and 503. `curl --retry` treats 408, 429, 500, 502, 503, 504, 522 and 524 as transient and honours `Retry-After` [@curl-manpage].

## Related topics

- [HTTP versions](topic:http-versions): how these semantics are serialised in HTTP/1.1, HTTP/2 and HTTP/3; multiplexing and pseudo-headers in depth.
- [HTTP caching](topic:http-caching): freshness, `Cache-Control`, validation; this guide covers only validators and `Vary`.
- [TLS](topic:tls): the secured connection `https` requires.
- [Proxies](topic:proxies): `Forwarded`, `X-Forwarded-*`, `Via` and what gateways change.
- [Connection management](topic:connection-management): keep-alive, pooling and the idle-timeout mismatch behind many 502s.
- [Timeouts and retries](topic:timeouts-retries): turning idempotency and `Retry-After` into a retry policy.

Defer: TRACE, CONNECT, OPTIONS, range requests, `Accept-Language`, `Expect: 100-continue`, authentication schemes, and rarely used status codes.
