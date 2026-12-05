---
domain: networking
topic: cdn
type: notes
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
      - quote: "For dynamic (non-cacheable) requests that are proxied to the origin, Origin Shield is always an incremental layer."
        supports: "For dynamic requests Origin Shield is always an incremental layer"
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
      - quote: "users who wish their full IP address to be hidden need to configure their client software, if possible, to include an ECS option specifying the wildcard address"
        supports: "A client can hide its address by sending an ECS option with source prefix-length 0, if its software supports it"
---

## Core ideas

- A CDN is a caching reverse [proxy](topic:proxies) fleet placed near users; every request is steered to some edge, then answered from cache or forwarded toward your origin.
- Steering is by DNS (the authoritative server picks an edge per resolver or client subnet) or by [anycast](topic:anycast-global-traffic); this guide covers the DNS side with a source.
- Caching is tiered: edge, optionally a mid-tier, then origin. The mid-tier exists to cut the number of locations that can ask your origin [@cf-origin-shield][@cf-tiered].
- Cache policy comes from your response headers; CDN-specific headers can differ from browser policy [@rfc9213].
- Purge is a distributed operation with its own limits, so design URLs so you rarely need it [@cf-purge].

## Key mechanisms

| Mechanism | What it does |
|---|---|
| DNS steering + ECS | Resolver passes a truncated client prefix so the CDN's authoritative DNS can pick a nearby edge [@rfc7871] |
| Tiered cache | Lower-tier misses go to an upper tier; only the upper tier contacts origin [@cf-tiered] |
| Origin Shield (CloudFront) | One extra cache layer all regional caches go through; consolidates simultaneous requests for one object to as few as one origin request [@cf-origin-shield] |
| Targeted cache control | `CDN-Cache-Control` is used by CDNs in preference to `Cache-Control`/`Expires` when valid [@rfc9213] |
| Stale serving | `stale-while-revalidate` and `stale-if-error` let a cache answer from stale copies [@rfc5861] |

## Facts worth remembering

- ECS: resolvers are strongly encouraged to truncate IPv4 to 24 bits and 56 bits are recommended for IPv6; a user can hide the full address by configuring client software, if possible, to send source prefix-length 0 [@rfc7871].
- `stale-if-error` applies to 500, 502, 503, 504 [@rfc5861].
- CloudFront bills Origin Shield per request; GET/HEAD with TTL under 3600 s count as dynamic, so Shield is always an extra layer for them [@cf-origin-shield].
- Origin Shield is a property of the origin; choose the AWS Region with lowest latency to the origin [@cf-origin-shield].
- Cloudflare purge returning 200 means the request was received, not that content was evicted; check `CF-Cache-Status` [@cf-purge].
- Hit ratio to origin load (derived, not from a source): origin RPS = total RPS x (1 - hit ratio).

## Common misconceptions

- "A CDN only helps static files." Tiering and consolidation target cacheable objects (inference); Origin Shield is documented as possibly not a good fit for low-cacheability or dynamic proxied content [@cf-origin-shield].
- "Purge succeeded, so users see new content." Verify per [@cf-purge]; browser caches are not purged by a CDN purge (inference).
- "More cache layers always cost less." Shield adds per-request charges [@cf-origin-shield].

## Practical implications

- Version asset URLs (content hash) instead of relying on purge.
- Set `CDN-Cache-Control` when edge and browser TTLs should differ [@rfc9213].
- Use `stale-if-error` so an origin outage degrades to stale content [@rfc5861].
- Log cache status per request; Shield hits are only visible in CloudFront logs if logging is on [@cf-origin-shield].

## Terminology

- Edge / PoP: the CDN location serving the user.
- Upper / lower tier: Cloudflare names for mid-tier and user-nearest caches [@cf-tiered].
- ECS: EDNS Client Subnet, DNS option carrying a client prefix [@rfc7871].
- Request collapsing: merging concurrent misses for one object into one origin fetch [@cf-origin-shield].
