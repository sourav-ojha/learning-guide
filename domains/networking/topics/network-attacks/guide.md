---
domain: networking
topic: network-attacks
type: guide
title: Common network attacks and defences
updated: 2026-12-02
references:
  - id: rfc4987
    title: "RFC 4987: TCP SYN Flooding Attacks and Common Mitigations"
    url: https://www.rfc-editor.org/rfc/rfc4987
    anchors:
      - quote: "exhaust the backlog of half-open connections associated with a port number"
        supports: "SYN flood exhausts the half-open backlog of one port, not bandwidth"
      - quote: "SYN cookies typically are not used by default on systems that implement them"
        supports: "SYN cookies typically not used by default"
      - quote: "end hosts should not rely on filtering policies to prevent attacks from spoofed segments"
        supports: "hosts should not rely on filtering to stop spoofed segments"
      - quote: "This can fail when the attacking packet rate is high and/or the backlog size is small"
        supports: "recycling the oldest half-open entry fails at high attack rates or small backlogs"
      - quote: "it can prevent some fraction of legitimate connections from becoming fully established"
        supports: "shorter SYN-RECEIVED timer can stop some legitimate connections completing"
      - quote: "The goal is to send a quick barrage of SYN segments from IP addresses (often spoofed) that will not generate replies to the SYN-ACKs that are produced."
        supports: "The attacker sends SYNs from spoofed or unresponsive addresses, so the final ACK never arrives"
      - quote: "a SYN flooding attack needs to send new barrages of bogus connection requests as soon as the TCBs from the previous barrage begin to be reclaimed"
        supports: "The attacker times new SYN bursts to the moment old entries are reclaimed"
    org: IETF
    accessed: 2026-12-02
    section: "2 Attack Description; 3 Common Defenses"
    kind: spec
  - id: rfc2827
    title: "RFC 2827: Network Ingress Filtering: Defeating Denial of Service Attacks which employ IP Source Address Spoofing"
    url: https://www.rfc-editor.org/rfc/rfc2827
    org: IETF
    accessed: 2026-12-02
    section: "1 Introduction; 2 Background; 3 Restricting Forged Traffic; 5 Liabilities"
    kind: spec
  - id: rfc3833
    title: "RFC 3833: Threat Analysis of the Domain Name System (DNS)"
    url: https://www.rfc-editor.org/rfc/rfc3833
    anchors:
      - quote: "The ID field in the DNS header is only a 16-bit field"
        supports: "DNS ID is 16 bits; guessing is feasible"
      - quote: "a properly paranoid resolver must always perform its own signature checking, and that this rule even applies to stub resolvers"
        supports: "resolver must do its own signature checking, even a stub"
      - quote: "DNSSEC does not help this, and may in fact make the problem worse for resolvers that check signatures"
        supports: "DNSSEC does not help against DoS and may make it worse"
    org: IETF
    accessed: 2026-12-02
    section: "2 Known Threats"
    kind: spec
  - id: rfc8446
    title: "RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3"
    url: https://www.rfc-editor.org/rfc/rfc8446
    org: IETF
    accessed: 2026-12-02
    section: "Abstract; 1 Introduction"
    kind: spec
  - id: cisa-ta14-017a
    title: "UDP-Based Amplification Attacks (Alert TA14-017A)"
    url: https://www.cisa.gov/news-events/alerts/2014/01/17/udp-based-amplification-attacks
    org: CISA
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "DNS 28 to 54 see: TA13-088A [ 4 ] NTP 556.9"
        supports: "Amplification factors: DNS 28 to 54, NTP 556.9"
      - quote: "SSDP 30.8 SEARCH request"
        supports: "SSDP amplification factor 30.8"
      - quote: "CLDAP [ 7 ] 56 to 70"
        supports: "CLDAP amplification factor 56 to 70"
      - quote: "Memcached [ 25 ] 10,000 to 51,000"
        supports: "memcached amplification factor 10,000 to 51,000"
      - quote: "the destination server (or amplifier) responds to the victim (instead of the attacker), creating a reflected denial-of-service (DoS) attack"
        supports: "You are the reflection target: inbound replies you never asked for"
  - id: linux-ip-sysctl
    title: "IP Sysctl - The Linux Kernel documentation"
    url: https://docs.kernel.org/networking/ip-sysctl.html
    org: The Linux kernel
    accessed: 2026-12-03
    section: "tcp_syncookies"
    kind: official-docs
    volatility: slow
    anchors:
      - quote: "It MUST NOT be used to help highly loaded servers"
        supports: "tcp_syncookies is a fallback, not for coping with legitimate load"
      - quote: "Send out syncookies when the syn backlog queue of a socket overflows."
        supports: "Linux sends syncookies only when the SYN backlog overflows (default 1)"
      - quote: "you can set this knob to 2 to enable unconditionally generation of syncookies"
        supports: "Setting tcp_syncookies to 2 generates syncookies unconditionally, for testing"
---

## Why it matters

Your `curl` works, the load balancer is healthy, and yet connections stall under a burst of SYNs, or clients get an answer from a name server that is not yours. These are not application bugs. They follow from two design facts: the internet does not authenticate source addresses, and protocols commit memory before the peer has proved anything. This guide is the map from attack class to the control that actually works.

## The 80/20

- **Spoofing is the root enabler.** Many attacks (SYN floods with fake sources, reflection) need a forged source address. Only filtering in the attacker's own network stops it at the root [@rfc2827].
- **State exhaustion is a different failure from bandwidth exhaustion.** A SYN flood fills a per-port backlog; your links can be idle [@rfc4987].
- **TLS and DNSSEC defeat forgery, not floods.** Authentication protects integrity and identity; availability is a separate problem [@rfc8446; @rfc3833].
- **Reflection turns small spoofed requests into large traffic at someone else.** The defence is closing amplifier services and filtering spoofing [@cisa-ta14-017a].
- **For a cloud app, relevance is by exposure** (derivation): public UDP services and TCP listeners matter most; the rest is TLS hygiene and an edge provider.

Defer: ARP and Wi-Fi layer-2 attacks, BGP hijacking (see [BGP](topic:bgp)), application-layer DoS (see [DDoS mitigation](topic:ddos-mitigation)).

## How it works

### Source address spoofing

IP carries a source address that routers never verify. An attacker who can send raw packets writes any source into the header. The countermeasure in [@rfc2827] is applied at the customer-facing ingress link of the provider: forward a packet only if its source falls within the prefix assigned to that customer, drop and log the rest [@rfc2827]. Two limits matter. It protects nothing against floods that use valid sources, and an attacker can still impersonate another host inside the same permitted prefix [@rfc2827]. Effectiveness depends on other operators deploying it [@rfc2827]. For you as a tenant this is an upstream property, not a setting.

### SYN flood

The server allocates state for every SYN it receives. The attacker sends SYNs from spoofed or unresponsive addresses, so the final ACK never arrives, and times new bursts to the moment old entries are reclaimed [@rfc4987]. The goal is only to exhaust the half-open backlog of a port [@rfc4987].

```
attacker --SYN(src=fake)--> server   [state allocated, SYN-RECEIVED]
server   --SYN-ACK-------> fake      (no reply, no ACK)
...backlog full: real client SYN is dropped or ignored
```

Defences listed in [@rfc4987], with their costs:

| Defence | Cost stated |
|---|---|
| Larger backlog | Scaling problems shown in FreeBSD 4.4; the RFC assumes other stacks are similar [@rfc4987] |
| Shorter SYN-RECEIVED timer | Can stop some legitimate connections from completing [@rfc4987] |
| Recycle oldest half-open entry | Fails at high attack rates or small backlogs [@rfc4987] |
| [SYN cookies](glossary:syn-cookie) | Incompatible with some TCP options; if the final ACK is lost the server application is never told; RFC 4987 says they are typically not used by default and are enabled under attack conditions or by administrators [@rfc4987]; Linux defaults to 1, active only when the SYN backlog overflows [@linux-ip-sysctl] |
| Firewall or proxy completes handshake | Moves the problem and changes end-to-end semantics [@rfc4987] |

The RFC also warns that hosts should not rely on filtering to stop spoofed segments [@rfc4987].

### On-path interception

Anyone on the path can read or alter plaintext. TLS is designed to prevent eavesdropping, tampering and message forgery, and the server side is always authenticated [@rfc8446]. The practical failure is not TLS itself but skipping authentication: a client that disables certificate verification gets encryption to whoever answered. See [TLS](topic:tls).

### DNS forgery and cache poisoning

A classic DNS query and answer are a single unsigned, unencrypted UDP packet each, so an attacker who can see or guess them can answer first [@rfc3833]. The threat analysis lists: interception of responses; guessing the 16-bit ID, easier when the client port is a known fixed value; name chaining through CNAME, NS and DNAME records; and betrayal by a trusted recursive server [@rfc3833]. Because the last one is outside the resolver's control, the RFC concludes a properly paranoid resolver must do its own signature checking, even a stub [@rfc3833].

DNSSEC validation addresses forged data, but its limits are explicit: no protection of the message header, signatures do not cover glue, and it does not help denial of service and may make it worse through signature-checking cost [@rfc3833]. See [DNS](topic:dns).

### Reflection and amplification

A UDP service that replies to a forged request sends the reply to the victim. Amplification is the ratio of reply to request payload. The CISA alert tabulates measured factors: DNS 28 to 54, NTP 556.9, SSDP 30.8, CLDAP 56 to 70, memcached 10,000 to 51,000 [@cisa-ta14-017a]. Recommended mitigations: BCP 38 ingress filtering, stateful UDP inspection, remotely triggered black-hole routing via BGP, response rate limiting, disabling unneeded services, and upstream coordination [@cisa-ta14-017a]. The same RFC 2827 section also describes the SYN/ACK variant, where a real host's address as spoofed source makes an innocent third party the target [@rfc2827].

## Practical examples

Detecting a SYN flood on a Linux host (command shape; counts will differ):

```sh
ss -tn state syn-recv | wc -l          # many entries = half-open pile-up
ss -tn state established | wc -l       # stays flat during the attack
sysctl net.ipv4.tcp_syncookies          # Linux: 0 off, 1 on under pressure
```

`tcp_syncookies` is Linux-specific. The kernel documentation says syncookies are sent when a socket's SYN backlog overflows, the default is 1, and setting it to 2 generates them unconditionally for testing [@linux-ip-sysctl]. It also calls them a fallback that must not be used to cope with legitimate load, and warns that they prevent some TCP extensions from being used [@linux-ip-sysctl].

Which attack applies to which asset (derivation):

| Asset | Relevant attacks | First control |
|---|---|---|
| Public HTTPS API | SYN flood, forged DNS for clients | Edge provider, TLS, DNSSEC-signed zone |
| Self-run DNS resolver or NTP server | Reflection | Do not expose; restrict to your own networks |
| Internal service calls | On-path interception | TLS with verification on |

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| New connections time out, existing fine | SYN backlog exhausted [@rfc4987] | Many `SYN-RECV` sockets, low bandwidth |
| Inbound bandwidth saturated with replies you never asked for | You are the reflection target [@cisa-ta14-017a] | Packet capture shows large UDP from port 53, 123, 11211 |
| Your server sends large UDP to unknown hosts | You are a reflector | Capture outbound; check exposed UDP listeners |
| Clients resolve a wrong address | Forged or poisoned answer [@rfc3833] | Query via a validating resolver; compare |
| SYN cookies on, throughput poor | Options such as window scaling lost [@rfc4987] | Compare negotiated options in a capture |

## Trade-offs

- SYN cookies versus options: stateless defence at the cost of TCP option support, so enable under pressure, not always [@rfc4987].
- Validating DNSSEC at the resolver adds signature work, which the threat analysis notes can worsen DoS [@rfc3833].
- Edge filtering versus end-to-end semantics: a proxy that completes handshakes changes what the server sees [@rfc4987].

## Troubleshooting

1. Is it bandwidth or state? Compare link utilisation with socket counts by state.
2. Capture a short sample (see [packet analysis](topic:packet-analysis)): are sources diverse, sequential, or from unrouted ranges?
3. Inbound large UDP you did not request: reflection; find the sender port.
4. Outbound large UDP: audit exposed UDP services.
5. Wrong DNS answers: query authoritative servers directly and compare with the resolver.

## Related topics

- [TCP](topic:tcp), [DNS](topic:dns), [TLS](topic:tls): the protocols attacked.
- [DDoS mitigation](topic:ddos-mitigation): scale-out defences for floods.
- [Firewalls and segmentation](topic:firewalls-segmentation), [BGP](topic:bgp): filtering and route-level attacks. Defer both until the basics here are clear.
