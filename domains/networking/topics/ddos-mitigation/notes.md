---
domain: networking
topic: ddos-mitigation
type: notes
title: DDoS attacks and mitigation
updated: 2026-12-02
references:
  - id: rfc4732
    title: "RFC 4732: Internet Denial-of-Service Considerations"
    url: https://www.rfc-editor.org/rfc/rfc4732
    org: IETF
    accessed: 2026-12-02
    section: "1 Introduction; 2 An Overview of Denial-of-Service Threats; 3 Attack Amplifiers; 4 DoS Mitigation Strategies"
    kind: spec
    anchors:
      - quote: "the first line of defense against DoS attacks must be to provision your service so that it can handle a foreseeable legitimate peak load"
        supports: "First defence is to provision for foreseeable peak load"
      - quote: "Filtering these attacks at the server does no good because the traffic has already traversed the link that is the scarce resource"
        supports: "Bandwidth floods cannot usefully be filtered at the server once the link is saturated"
      - quote: "Such flows need to be filtered at some point closer to the attacker."
        supports: "Such flows need to be filtered closer to the attacker"
      - quote: "Filtering these attacks at the server does no good because the traffic has already traversed the link that is the scarce resource."
        supports: "Filtering a bandwidth flood at the victim's server does no good once the link is full; it must happen closer to the attacker"
  - id: cisa-ta14-017a
    title: "UDP-Based Amplification Attacks (Alert TA14-017A)"
    url: https://www.cisa.gov/news-events/alerts/2014/01/17/udp-based-amplification-attacks
    org: CISA
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "DNS 28 to 54 see: TA13-088A [ 4 ] NTP 556.9 see: TA14-013A"
        supports: "DNS 28 to 54, NTP 556.9 bandwidth amplification factor"
      - quote: "Memcached [ 25 ] 10,000 to 51,000"
        supports: "memcached 10,000 to 51,000 bandwidth amplification factor"
  - id: rfc4987
    title: "RFC 4987: TCP SYN Flooding Attacks and Common Mitigations"
    url: https://www.rfc-editor.org/rfc/rfc4987
    org: IETF
    accessed: 2026-12-02
    section: "2 Attack Description; 3 Common Defenses"
    kind: spec
    anchors:
      - quote: "merely attempts to exhaust the backlog of half-open connections associated with a port number"
        supports: "SYN flood fills a port's half-open backlog"
  - id: cf-rapid-reset
    title: "HTTP/2 Rapid Reset: deconstructing the record-breaking attack"
    url: https://blog.cloudflare.com/technical-breakdown-http2-rapid-reset-ddos-attack/
    org: Cloudflare
    accessed: 2026-12-02
    kind: engineering
    anchors:
      - quote: "peaked just above 201 million requests per second"
        supports: "Rapid Reset peak just above 201 million requests per second"
      - quote: "a botnet of merely 20,000 machines"
        supports: "botnet of about 20,000 machines"
      - quote: "stream concurrency on its own cannot mitigate rapid reset"
        supports: "Concurrency limits alone do not stop Rapid Reset"
      - quote: "Cloudflare reduced maximum stream concurrency to 64"
        supports: "Cloudflare lowered concurrency limit to 64"
      - quote: "we changed the maximum stream concurrency to 100"
        supports: "Concurrency limit changed back to 100"
---

## Core ideas

- Classify by the resource exhausted: link bandwidth, per-connection state, or application CPU and memory [@rfc4732].
- Filtering a bandwidth flood at the victim's server does no good once the link is full; it must happen closer to the attacker [@rfc4732].
- Reflection makes the attacker's traffic arrive from innocent servers, multiplied by amplification [@cisa-ta14-017a].
- A sufficiently subtle attack is indistinguishable from a flash crowd in principle [@rfc4732]; mitigation raises cost rather than guaranteeing prevention.
- Layers: provision for peak, absorb at an edge, rate-limit, hide the origin (derivation from the sources below).

## Key mechanisms

| Class | Exhausts | Example | Control |
|---|---|---|---|
| Volumetric | Link bandwidth | UDP reflection [@cisa-ta14-017a] | Upstream absorption, RTBH, BCP 38 [@cisa-ta14-017a] |
| State / protocol | Connection tables | SYN flood [@rfc4987] | SYN cookies, proxying [@rfc4987] |
| Application | CPU, memory, app limits | HTTP/2 Rapid Reset [@cf-rapid-reset] | Per-client abuse detection, patching [@cf-rapid-reset] |

## Facts worth remembering

- Amplification factors: NTP 556.9, memcached 10,000 to 51,000 [@cisa-ta14-017a].
- Rapid Reset peaked just above 201 million requests per second, from a botnet of about 20,000 machines [@cf-rapid-reset].
- Stream concurrency limits alone do not stop Rapid Reset, because cancelled streams stop counting [@cf-rapid-reset].
- Lowering Cloudflare's concurrency limit to 64 caused 499 errors for legitimate clients, so it was changed to 100 [@cf-rapid-reset].
- RFC 4732 says the first defence is to provision for foreseeable peak load [@rfc4732].

## Common misconceptions

- "Firewall on my server blocks floods." Once the link is saturated, filtering at the server does little [@rfc4732].
- "Only big attacks matter." State exhaustion needs little bandwidth [@rfc4987].
- "Rate limiting by IP is enough." Fine against few sources; a botnet spreads load, and reflection sources are third parties (derivation).
- "Mitigation is free of side effects." Blocklists and hard limits can block legitimate traffic [@rfc4732].

## Practical implications

- Put an edge/CDN in front and make the origin reachable only through it (derivation; see [CDN](topic:cdn)).
- Rate limit per client and per route; cache what you can.
- Do not expose UDP services that amplify.
- Patch protocol implementations when new application-layer attacks appear [@cf-rapid-reset].

## Terminology

- Volumetric attack: saturates bandwidth.
- [Reflection and amplification](glossary:reflection-amplification).
- [SYN cookie](glossary:syn-cookie).
- RTBH: remotely triggered black hole routing, dropping traffic via BGP [@cisa-ta14-017a].
- Flash crowd: legitimate surge resembling an attack [@rfc4732].
