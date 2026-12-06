---
domain: networking
topic: network-attacks
type: notes
title: Common network attacks and defences
updated: 2026-12-02
references:
  - id: rfc4987
    title: "RFC 4987: TCP SYN Flooding Attacks and Common Mitigations"
    url: https://www.rfc-editor.org/rfc/rfc4987
    org: IETF
    accessed: 2026-12-02
    section: "2 Attack Description; 3 Common Defenses"
    kind: spec
    anchors:
      - quote: "exhaust the backlog of half-open connections associated with a port number"
        supports: "SYN flood targets the half-open backlog of one port, not bandwidth"
      - quote: "does not impact outgoing connection requests, nor previously established connections to the victim port"
        supports: "existing and outgoing connections keep working during a SYN flood"
      - quote: "SYN cookies typically are not used by default on systems that implement them"
        supports: "SYN cookies typically not used by default"
      - quote: "commonly implemented schemes are incompatible with some TCP options"
        supports: "SYN cookies incompatible with some TCP options"
      - quote: "SYN cookies go a step further and allocate no state at all for connections in SYN-RECEIVED"
        supports: "SYN cookies keep no state in SYN-RECEIVED"
      - quote: "has not been designed to scale past backlogs of a few hundred"
        supports: "larger backlog scales poorly in FreeBSD 4.4"
      - quote: "It is reasonable to assume that other TCP implementations have similar design factors that limit their performance with large backlogs"
        supports: "RFC says it is reasonable to assume other TCP implementations are similar"
  - id: rfc2827
    title: "RFC 2827: Network Ingress Filtering: Defeating Denial of Service Attacks which employ IP Source Address Spoofing"
    url: https://www.rfc-editor.org/rfc/rfc2827
    org: IETF
    accessed: 2026-12-02
    section: "1 Introduction; 2 Background; 3 Restricting Forged Traffic; 5 Liabilities"
    kind: spec
    anchors:
      - quote: "does absolutely nothing to protect against flooding attacks which originate from valid prefixes"
        supports: "ingress filtering does nothing against floods from valid prefixes"
      - quote: "it does not preclude an attacker using a forged source address of another host within the permitted prefix filter range"
        supports: "ingress filtering cannot stop spoofing inside the permitted prefix"
  - id: rfc3833
    title: "RFC 3833: Threat Analysis of the Domain Name System (DNS)"
    url: https://www.rfc-editor.org/rfc/rfc3833
    org: IETF
    accessed: 2026-12-02
    section: "2 Known Threats"
    kind: spec
    anchors:
      - quote: "DNSSEC does not provide any protection against modification of the DNS message header"
        supports: "DNSSEC does not protect DNS message header"
      - quote: "DNSSEC signatures do not cover glue records"
        supports: "DNSSEC does not cover glue records"
      - quote: "DNSSEC does not help this, and may in fact make the problem worse for resolvers"
        supports: "DNSSEC does not help DoS and may worsen it"
      - quote: "The ID field in the DNS header is only a 16-bit field and the server UDP port associated with DNS is a well-known value"
        supports: "DNS forgery: 16-bit ID and well-known port make guessing feasible"
      - quote: "so there are only 2**32 possible combinations of ID and client UDP port for a given client and server"
        supports: "With a well-known server port only 2**32 ID and client-port combinations remain"
  - id: rfc8446
    title: "RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3"
    url: https://www.rfc-editor.org/rfc/rfc8446
    org: IETF
    accessed: 2026-12-02
    section: "Abstract; 1 Introduction"
    kind: spec
    anchors:
      - quote: "designed to prevent eavesdropping, tampering, and message forgery"
        supports: "TLS designed to prevent eavesdropping, tampering and forgery"
      - quote: "The server side of the channel is always authenticated; the client side is optionally authenticated"
        supports: "TLS 1.3 always authenticates server; client auth optional"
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
---

## Core ideas

- Most classic network attacks exploit one of two missing properties: nothing proves who sent a packet (source spoofing), or the receiver commits resources before the peer has proven anything (state exhaustion).
- IP source addresses are unauthenticated; the fix is filtering at the edge of the sender's network, not at the victim [@rfc2827].
- Cryptographic identity (TLS for connections, DNSSEC for DNS data) defeats on-path forgery; it does not stop floods.
- Each attack maps to one control. Match the control to the attack, not the other way round.

## Key mechanisms

| Attack | Exploits | Control |
|---|---|---|
| Spoofed-source traffic | Source address is not checked | Ingress filtering at the source network [@rfc2827]; [reverse path filtering](glossary:reverse-path-filtering) is the host/router analogue (derivation) |
| SYN flood | Server allocates state per SYN [@rfc4987] | [SYN cookies](glossary:syn-cookie), larger backlog, proxying [@rfc4987] |
| On-path interception or tampering | Plaintext traffic | TLS: designed to prevent eavesdropping, tampering and forgery [@rfc8446] |
| DNS forgery / cache poisoning | One unsigned UDP packet, 16-bit ID, known port [@rfc3833] | DNSSEC validation [@rfc3833]; randomised ports (inference: the RFC counts only 2**32 ID and client-port combinations because the server port is well known) [@rfc3833] |
| Reflection and amplification | Spoofed source plus a UDP service that answers more than it was asked [@cisa-ta14-017a] | BCP 38 filtering, rate limiting of responses, closing exposed services [@cisa-ta14-017a] |

## Facts worth remembering

- SYN flooding targets the half-open backlog of one port, not bandwidth; existing and outgoing connections keep working [@rfc4987].
- SYN cookies keep no state in SYN-RECEIVED but are incompatible with some TCP options, and the RFC says they are typically not used by default [@rfc4987].
- Ingress filtering "does absolutely nothing" against floods from valid prefixes, and cannot stop spoofing of another address inside the permitted prefix [@rfc2827].
- DNSSEC does not protect the DNS message header, does not cover glue records, may worsen DoS, and does not stop amplification [@rfc3833].
- Reported bandwidth amplification factors: DNS 28 to 54, NTP 556.9, Memcached 10,000 to 51,000 [@cisa-ta14-017a].
- TLS 1.3 always authenticates the server; client authentication is optional [@rfc8446].

## Common misconceptions

- "A bigger backlog stops SYN floods." The RFC reports that FreeBSD 4.4 was not designed to scale past backlogs of a few hundred and calls it reasonable to assume other TCP implementations are similar [@rfc4987].
- "DNSSEC makes DNS safe." It authenticates data, not the channel, and leaves DoS and amplification open [@rfc3833].
- "Spoofing needs a compromised network between you and the victim." Only the sender's own network must permit it; the victim cannot filter it out reliably [@rfc2827].
- "Reflection is the victim's misconfiguration." The reflectors are third-party servers that answer spoofed requests [@cisa-ta14-017a].

## Practical implications

- Cloud-hosted app (derivation, not from a source): you cannot run BCP 38 for the internet. Your levers are TLS everywhere, validating resolvers, not exposing UDP services (DNS resolver, NTP, memcached) publicly, and an upstream edge for floods (see [DDoS mitigation](topic:ddos-mitigation)).
- A SYN flood shows as many connections in SYN-RECEIVED with nothing established; confirm with `ss -tn state syn-recv`.
- Do not expose recursive resolvers or memcached to the internet; they are reflectors.

## Terminology

- Spoofing: forging the source address of a packet.
- On-path attacker: a party that can see or alter packets between two endpoints.
- Cache poisoning: getting a resolver to store a forged answer [@rfc3833].
- [Reflection and amplification](glossary:reflection-amplification): spoofed requests make a third-party server send larger replies to the victim.
- [SYN cookie](glossary:syn-cookie): encoding handshake state in the SYN-ACK sequence number [@rfc4987].
