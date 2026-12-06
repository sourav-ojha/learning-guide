---
domain: networking
topic: ddos-mitigation
type: guide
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
      - quote: "Such flows need to be filtered at some point closer to the attacker"
        supports: "Bandwidth-flood filtering must move closer to the attacker"
      - quote: "in principle it is not possible to distinguish between a sufficiently subtle DoS attack and a flash crowd"
        supports: "A subtle attack is indistinguishable from a flash crowd in principle"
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
      - quote: "SSDP 30.8 SEARCH request"
        supports: "SSDP 30.8 bandwidth amplification factor"
      - quote: "CLDAP [ 7 ] 56 to 70"
        supports: "CLDAP 56 to 70 bandwidth amplification factor"
  - id: rfc2827
    title: "RFC 2827: Network Ingress Filtering: Defeating Denial of Service Attacks which employ IP Source Address Spoofing"
    url: https://www.rfc-editor.org/rfc/rfc2827
    org: IETF
    accessed: 2026-12-02
    section: "1 Introduction; 3 Restricting Forged Traffic"
    kind: spec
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
      - quote: "commonly implemented schemes are incompatible with some TCP options"
        supports: "SYN cookies come at the cost of some TCP options"
  - id: cf-rapid-reset
    title: "HTTP/2 Rapid Reset: deconstructing the record-breaking attack"
    url: https://blog.cloudflare.com/technical-breakdown-http2-rapid-reset-ddos-attack/
    org: Cloudflare
    accessed: 2026-12-02
    kind: engineering
    anchors:
      - quote: "peaked just above 201 million requests per second"
        supports: "Rapid Reset peak just above 201 million requests per second"
      - quote: "When a client cancels a stream, it instantly gets the ability to open another stream in its place"
        supports: "Cancelled streams stop counting against the concurrency limit"
      - quote: "Cloudflare reduced maximum stream concurrency to 64"
        supports: "Cloudflare lowered concurrency limit to 64"
---

## Why it matters

Availability fails in ways code review does not catch: a link saturated with traffic nobody requested, a connection table full of half-open entries, or an endpoint spending CPU on requests that cost the attacker almost nothing. The design question is not "can I stop it" but "where does it get absorbed, and what does it cost legitimate users".

## The 80/20

- **Name the exhausted resource.** Bandwidth, state, or application work. The control depends on it [@rfc4732].
- **Bandwidth attacks are not solved at your server.** Filtering after the link fills does little; it needs to happen closer to the attacker [@rfc4732]. Absorbing it at a network with more capacity than the attack is a derivation, not an RFC 4732 claim.
- **Reflection is spoofing plus amplification.** Small forged requests produce large replies at the victim [@cisa-ta14-017a].
- **Application attacks look like valid traffic.** They need per-client behaviour limits and patched software [@cf-rapid-reset].
- **Layer it:** provision for peak, edge absorption, rate limits, origin protection. No single layer suffices (derivation).

Defer: scrubbing-centre internals, BGP flowspec, anycast capacity planning (see [anycast](topic:anycast-global-traffic)).

## How it works

### Classifying by resource

RFC 4732 groups attacks on end systems by what they consume: application resources such as memory, CPU, disk and connection limits; operating-system resources such as connection state (SYN flood) or CPU in connection lookups (ACK flood); and quota or lockout mechanisms an attacker can trigger deliberately [@rfc4732]. Pure bandwidth attacks congest the link regardless of what the host does [@rfc4732].

### State exhaustion

The SYN flood fills a port's half-open backlog from spoofed sources while links stay idle [@rfc4987]. Defences: [SYN cookies](glossary:syn-cookie) hold no state until the ACK, but commonly implemented schemes are incompatible with some TCP options; a proxy completes the handshake instead [@rfc4987]. RFC 4732 states the principle: avoid keeping state for unverified hosts [@rfc4732].

### Reflection and amplification

The attacker sends requests with the victim's address as source to UDP services; replies go to the victim. CISA defines bandwidth amplification factor as reply payload over request payload, and lists DNS 28 to 54, SSDP 30.8, NTP 556.9, CLDAP 56 to 70, and memcached 10,000 to 51,000 [@cisa-ta14-017a].

```
attacker --(src=victim, 60 B)--> open resolver / NTP / memcached
victim  <--------(large replies)-- many reflectors
```

The victim sees traffic from legitimate servers, so source blocking by reputation is ineffective (derivation). The root fix is [ingress filtering](glossary:reverse-path-filtering) by the attacker's network [@rfc2827], which depends on third-party deployment.

### Application-layer attacks

HTTP/2 Rapid Reset (CVE-2023-44487): a client opens a stream and immediately cancels it with RST_STREAM. Cancelled streams stop counting against the concurrent-stream limit, so the client can issue a new request at once, while the server may already have forwarded the work upstream [@cf-rapid-reset]. Cloudflare reported a peak just above 201 million requests per second from a botnet of about 20,000 machines [@cf-rapid-reset]. Its response combined monitoring client-sent RST_STREAM frames, closing abusive connections, and blocking offending IPs from HTTP/2 for a time [@cf-rapid-reset].

### Layered mitigation (derivation, supported by the sources above)

1. **Provision** for foreseeable peak load [@rfc4732].
2. **Edge absorption.** A provider with more capacity than the attack takes the traffic; the author of [@cf-rapid-reset] advises a mitigation service in front of web-facing servers. See [CDN](topic:cdn).
3. **Network controls.** RTBH via BGP, response rate limiting on UDP services, stateful UDP inspection, and upstream contacts [@cisa-ta14-017a].
4. **Per-client rate limits** at the edge and application, per route, with caching for cheap responses.
5. **Origin protection.** Accept traffic only from the edge (allow-list its ranges or authenticate edge-to-origin). Not covered by the sources; this is design practice.
6. **Patch and configure protocols** (HTTP/2 limits, SYN cookies).

## Practical examples

Worked arithmetic (derivation using the CISA range): a 60-byte request to a service with BAF 50 yields roughly 3 000 bytes. At 100 Mbit/s of forged requests, 5 Gbit/s arrives at the victim. Numbers are illustrative.

Is it state or bandwidth? (command shape, example output omitted)

```sh
ss -s                                # socket counts by state
sar -n DEV 1                         # interface throughput
```

An edge rate-limit rule, in generic pseudo-form (illustrative, not a real product syntax):

```
if requests_per_10s(client_ip, path=/login) > 20: challenge or 429
```

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Latency and loss for all, link at capacity | Volumetric attack | Interface counters; inbound UDP from well-known ports [@cisa-ta14-017a] |
| New connections fail, links idle | SYN flood | Many half-open sockets [@rfc4987] |
| CPU high, request rate normal-looking | Application attack | Per-client request distribution; protocol-level abuse [@cf-rapid-reset] |
| Legitimate users blocked after mitigation | Over-aggressive limits or blocklists | Compare blocked set with known good clients [@rfc4732] |
| 499 errors after tightening limits | Concurrency set too low | Cloudflare saw this at 64 [@cf-rapid-reset] |
| Origin hit directly, bypassing edge | Origin address known | Origin logs show non-edge sources (derivation) |

## Trade-offs

- Provisioning is simple but costs money all the time; edge services convert it to a variable cost (derivation).
- Strict rate limits stop bots but risk flash-crowd false positives; RFC 4732 says the two can be indistinguishable in principle [@rfc4732].
- Blackholing the target ends the attack and also the service (RTBH drops traffic [@cisa-ta14-017a]); use it as a last resort.
- Challenges and puzzles raise attacker cost but add user friction and are weakened by bots [@rfc4732].

## Troubleshooting

1. Check bandwidth versus state versus CPU.
2. Capture a sample (see [packet analysis](topic:packet-analysis)): source diversity, ports, protocol.
3. Large UDP from 53/123/11211 etc: reflection; engage upstream.
4. Half-open pile-up: SYN cookies (RFC 4987 says they should not be enabled by default, because of the TCP-option cost, so enable them deliberately) or an edge proxy.
5. Valid-looking requests: find the abused route, add rate limits, patch.
6. After mitigation, check for collateral damage.

## Related topics

- [Common network attacks](topic:network-attacks): the mechanisms in isolation.
- [CDN](topic:cdn): the usual absorption layer.
- [Anycast](topic:anycast-global-traffic), [load balancing](topic:load-balancing): spreading load. Defer scrubbing and BGP-based mitigation until the layers above are in place.
