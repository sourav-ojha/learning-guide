---
domain: networking
topic: icmp-mtu
type: notes
title: ICMP, MTU and fragmentation
updated: 2026-12-02
references:
  - id: rfc792
    title: "RFC 792: Internet Control Message Protocol"
    url: https://www.rfc-editor.org/rfc/rfc792
    org: IETF
    author: J. Postel
    published: 1981-09
    accessed: 2026-12-02
    section: "Echo or Echo Reply; Time Exceeded; Destination Unreachable"
    kind: spec
  - id: rfc1191
    title: "RFC 1191: Path MTU Discovery"
    url: https://www.rfc-editor.org/rfc/rfc1191
    org: IETF
    accessed: 2026-12-02
    section: "2 Protocol overview; 3 Host specification"
    kind: spec
    anchors:
      - quote: "must be able to forward a datagram of 68 octets"
        supports: "Minimum IPv4 PMTU estimate is 68 octets"
  - id: rfc8201
    title: "RFC 8201: Path MTU Discovery for IP version 6"
    url: https://www.rfc-editor.org/rfc/rfc8201
    org: IETF
    accessed: 2026-12-02
    section: "1 Introduction; 3 Protocol Overview; 4 Protocol Requirements; 6 Security"
    kind: spec
    anchors:
      - quote: "The recommended setting for this timer is twice its minimum value (10 minutes)"
        supports: "Probe for larger PMTU after 5 min minimum, 10 min recommended"
  - id: rfc4821
    title: "RFC 4821: Packetization Layer Path MTU Discovery"
    url: https://www.rfc-editor.org/rfc/rfc4821
    org: IETF
    accessed: 2026-12-02
    section: "1 Introduction; 2 Overview"
    kind: spec
  - id: rfc6691
    title: "RFC 6691: TCP Options and Maximum Segment Size (MSS)"
    url: https://www.rfc-editor.org/rfc/rfc6691
    org: IETF
    accessed: 2026-12-02
    section: "2 The Short Statement"
    kind: spec
---

## Core ideas

- ICMP carries errors and diagnostics about IP delivery; ping uses echo, traceroute uses TTL-expired errors [@rfc792].
- MTU is the largest IP packet a link carries; the path MTU is the smallest along the path. MSS is the TCP payload ceiling derived from it [@rfc1191][@rfc6691].
- Senders discover path MTU from ICMP "too big" errors, so filtering ICMP breaks it [@rfc1191][@rfc8201].
- Tunnels and VPNs shrink the usable MTU by their header overhead (derivation).
- A path MTU black hole looks like: handshake works, small requests work, large transfers hang [@rfc8201].

## Key mechanisms

- Echo (type 8) and Echo Reply (type 0) match by identifier and sequence number [@rfc792].
- Time Exceeded (type 11, code 0) is sent when TTL hits zero; this is how traceroute learns hops [@rfc792].
- IPv4 PMTUD: sender sets DF; a router that cannot forward replies with Destination Unreachable code 4 carrying the next-hop MTU; sender lowers its estimate and never raises it from that message [@rfc1191].
- IPv6: routers do not fragment in transit; ICMPv6 Packet Too Big informs the sender, which fragments at the source or lowers its size [@rfc8201].
- PLPMTUD probes with larger packets and does not depend on ICMP delivery [@rfc4821].
- ICMP errors include the original IP header plus the first 64 bits of data; no ICMP error is sent about an ICMP message [@rfc792].

## Facts worth remembering

| Fact | Value | Source |
|---|---|---|
| Echo / Echo Reply | type 8 / type 0 | [@rfc792] |
| Time Exceeded | type 11 | [@rfc792] |
| Fragmentation needed and DF set | type 3, code 4 | [@rfc792] |
| Minimum IPv4 PMTU estimate | 68 octets | [@rfc1191] |
| MSS | MTU minus fixed headers: 40 (IPv4) or 60 (IPv6) | [@rfc6691] |
| Probe for larger PMTU | not sooner than 5 min after a too-big message; 10 min recommended | [@rfc1191][@rfc8201] |

## Common misconceptions

- "Ping failing means the host is down." Echo may simply be filtered; the TCP port may be fine.
- "Block all ICMP for security." Blocking too-big messages causes black holes [@rfc8201].
- "MTU and MSS are the same." MSS excludes IP and TCP headers [@rfc6691].
- "A traceroute hop with stars is down." Routers may rate-limit or not send Time Exceeded (derivation).

## Practical implications

- Allow ICMP type 3 code 4 (and ICMPv6 Packet Too Big) in security groups and firewalls.
- Subtract tunnel overhead from the interface MTU, or clamp MSS at the tunnel edge (practice; see guide).
- Test with DF-set pings of increasing size to find the path MTU.
- Suspect MTU when small requests succeed and large ones stall.

## Terminology

- **MTU**: largest packet a link can carry without fragmenting.
- **PMTU**: smallest MTU on a path [@rfc1191].
- **MSS**: largest TCP payload a peer will accept per segment [@rfc6691].
- **DF**: Don't Fragment flag [@rfc1191].
- **Black hole**: a path that silently drops oversized packets with no error reaching the sender.
- **PLPMTUD**: probing-based path MTU discovery [@rfc4821].
