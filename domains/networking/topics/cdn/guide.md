---
domain: networking
topic: cdn
type: guide
title: CDNs and edge delivery
updated: 2026-12-02
references:
  - id: cf-origin-shield
    title: "Use Amazon CloudFront Origin Shield"
    url: https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/origin-shield.html
    org: AWS
    accessed: 2026-12-02
    section: "Use cases; Choose the AWS Region; Estimate costs; Origin Shield and CloudFront logging"
    kind: official-docs
    anchors:
      - quote: "consolidated with other requests for the same object, resulting in as few as one request going to your origin"
        supports: "Origin Shield consolidates concurrent requests for the same object into as few as one origin request"
      - quote: "get and head requests that have a time to live (ttl) setting of less than 3600 seconds are considered dynamic requests"
        supports: "GET/HEAD with TTL under 3600 s count as dynamic requests for Origin Shield billing"
      - quote: "dynamic content that is proxied to the origin, content with low cacheability, or content that is infrequently requested"
        supports: "Origin Shield is documented as a possibly poor fit for dynamic proxied, low-cacheability and rarely requested content"
  - id: cf-tiered
    title: "Tiered Cache"
    url: https://developers.cloudflare.com/cache/how-to/tiered-cache/
    org: Cloudflare
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "if the upper-tier does not have the content, only the upper-tier can ask the origin for content"
        supports: "Cloudflare Tiered Cache: only the upper tier contacts the origin on a miss"
  - id: cf-purge
    title: "Purge cache"
    url: https://developers.cloudflare.com/cache/how-to/purge-cache/
    org: Cloudflare
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "it does not confirm that cloudflare cached the targeted content or evicted any content"
        supports: "A Cloudflare purge 200 only acknowledges receipt of the request"
  - id: rfc9213
    title: "RFC 9213: Targeted HTTP Cache Control"
    url: https://www.rfc-editor.org/rfc/rfc9213
    org: IETF
    author: S. Ludin, M. Nottingham, Y. Wu
    published: 2022-06
    accessed: 2026-12-02
    section: "2 Targeted Cache-Control Header Fields"
    kind: spec
    anchors:
      - quote: "it must ignore the cache-control and expires header fields in that response, unless no valid, non-empty value is available"
        supports: "A cache that finds a valid targeted field uses it and ignores Cache-Control and Expires, else falls back"
  - id: rfc5861
    title: "RFC 5861: HTTP Cache-Control Extensions for Stale Content"
    url: https://www.rfc-editor.org/rfc/rfc5861
    org: IETF
    author: M. Nottingham
    published: 2010-05
    accessed: 2026-12-02
    section: "3 The stale-while-revalidate Cache-Control Extension; 4 The stale-if-error Cache-Control Extension"
    kind: spec
    anchors:
      - quote: "an error is any situation that would result in a 500, 502, 503, or 504 HTTP response status code being returned"
        supports: "stale-if-error applies to 500, 502, 503 and 504"
  - id: rfc7871
    title: "RFC 7871: Client Subnet in DNS Queries"
    url: https://www.rfc-editor.org/rfc/rfc7871
    org: IETF
    author: C. Contavalli, W. van der Gaast, D. Lawrence, W. Kumari
    published: 2016-05
    accessed: 2026-12-02
    section: "7.1.1; 11.1 Privacy"
    kind: spec
    anchors:
      - quote: "recursive resolvers are strongly encouraged to conceal part of the user's IP address by truncating IPv4 addresses to 24 bits. 56 bits are recommended for IPv6"
        supports: "ECS truncation: strongly encouraged /24 for IPv4, /56 recommended for IPv6"
---

## Why it matters

A CDN is the first server your users actually talk to. It explains why users in Mumbai are fast while your origin sits in Virginia, why an origin that is fine at 100 req/s melts on a cache flush, why a deploy shows old JavaScript for an hour, and why a 502 now has two possible authors. It builds on [HTTP caching](topic:http-caching), [DNS](topic:dns) and [proxies](topic:proxies).

## The 80/20

1. **Steering picks the edge.** Via DNS answers tailored to the resolver or client subnet, or via [anycast](topic:anycast-global-traffic). Wrong steering means a far edge, not an error.
2. **Hit ratio controls origin load.** Origin traffic is what the cache does not absorb; a small drop in hit ratio multiplies origin load (derivation below).
3. **Tiers and shielding protect origin.** They reduce how many CDN locations can miss to your origin [@cf-tiered][@cf-origin-shield].
4. **Your headers are the cache policy.** Cache key and TTL decide everything; `CDN-Cache-Control` lets the edge differ from browsers [@rfc9213].
5. **Purge is the escape hatch, not the plan.** Use versioned URLs (inference).
6. **The edge adds failure modes**: stale content, cache key mistakes, a second layer of 5xx and timeouts.

Defer: multi-CDN, edge compute, video packaging, vendor pricing.

## How it works

### Getting to an edge

With DNS steering, the CDN's authoritative servers answer with an edge address. They normally see only the recursive resolver's IP, which is poor when a resolver is far from its clients. EDNS Client Subnet lets the resolver pass a truncated client prefix [@rfc7871]. RFC 7871 is Informational and describes existing behaviour. It strongly encourages truncating IPv4 addresses to 24 bits and recommends 56 bits for IPv6, recommends the feature be turned off by default, and notes the privacy cost: the prefix is visible along the resolution chain [@rfc7871]. Anycast alternatives are covered in the [anycast topic](topic:anycast-global-traffic).

### Edge, mid-tier, origin

```
user -> edge (lower tier) -> upper tier / shield -> origin
          hit: answer        hit: answer           only here
```

Cloudflare Tiered Cache: lower tiers ask an upper tier, and only the upper tier may contact the origin; origin connections then come from few locations [@cf-tiered]. CloudFront Origin Shield routes all regional-cache misses through one chosen Region, and concurrent requests for the same object are consolidated into as few as one origin request [@cf-origin-shield]. The docs say it may not be a good fit for dynamic content proxied to the origin, content with low cacheability or content that is infrequently requested [@cf-origin-shield].

### Cache policy

The CDN honours your response headers per [HTTP caching](topic:http-caching). RFC 9213 adds `CDN-Cache-Control`: if a CDN finds a valid one, it uses it and ignores `Cache-Control` and `Expires`; otherwise it falls back [@rfc9213]. Example: `Cache-Control: max-age=60` for browsers, `CDN-Cache-Control: max-age=3600` for the edge. Whether a given vendor implements it is a per-vendor question to check.

`stale-while-revalidate=N` lets a cache serve stale for N seconds while revalidating in the background; `stale-if-error=N` lets it serve stale on 500, 502, 503 or 504 [@rfc5861].

### Purging

Cloudflare offers purge by URL, tag, hostname, prefix and everything, with per-plan rate limits; a 200 only acknowledges receipt, so verify with the cache status header [@cf-purge].

## Practical examples

Illustrative output (example values; the header name is Cloudflare's, per [@cf-purge]):

```
$ curl -sI https://static.example.com/app.3f9a1c.js | grep -i -E 'cache|age'
cache-control: public, max-age=31536000, immutable
cf-cache-status: HIT
age: 4021
```

Worked calculation (derived): 5,000 req/s, 98% hit ratio gives 100 req/s to origin; at 90% it is 500 req/s, five times more, for an eight-point drop. A cache key that accidentally includes a per-user query parameter can cause exactly this drop.

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Old content after deploy | TTL not expired, no purge, browser cache | Cache status header, `age` |
| Origin overload after purge-everything | Cold cache, all misses | Origin RPS spike matching purge time |
| Low hit ratio | Cache key too varied (cookies, query strings), short TTL, uncacheable headers | Compare cache keys of two "same" requests |
| 502/504 only via CDN | Edge cannot reach or times out on origin | Request origin directly, compare |
| Wrong region served | Resolver far from client, no ECS | Resolve edge IP from client network |
| Shield cost surprise | TTL under 3600 s counted as dynamic [@cf-origin-shield] | Billing by request type |

## Trade-offs

- Long TTL plus versioned URLs: best hit ratio, needs a build pipeline.
- Short TTL: fresh but heavy origin load; mitigate with `stale-while-revalidate` [@rfc5861].
- Extra tier: lower origin load, extra hop on misses (inference) and extra cost [@cf-origin-shield].
- ECS: better steering, less privacy [@rfc7871].

## Troubleshooting

1. Reproduce through the CDN and read cache status, `age`, and `cache-control`.
2. Bypass the CDN with a direct origin request; if the origin is also wrong, it is not a CDN problem.
3. Compare cache keys of the slow and fast requests.
4. Check CDN logs for tier or shield hits where available [@cf-origin-shield].
5. After a purge, re-request and confirm status is no longer a hit [@cf-purge].

## Related topics

- [HTTP caching](topic:http-caching): the header semantics the CDN obeys.
- [Anycast and global traffic](topic:anycast-global-traffic): the other steering method.
- [DDoS mitigation](topic:ddos-mitigation): why the edge absorbs attacks.
- [TLS](topic:tls): edge termination and origin connections.
- Defer: multi-CDN, edge compute.
