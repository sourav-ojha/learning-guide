---
domain: networking
topic: vpn-tunneling
type: notes
title: VPNs and tunnelling
updated: 2026-12-02
references:
  - id: rfc4301
    title: "RFC 4301: Security Architecture for the Internet Protocol"
    url: https://www.rfc-editor.org/rfc/rfc4301
    org: IETF
    author: S. Kent, K. Seo
    published: 2005-12
    accessed: 2026-12-02
    section: "3.2 How IPsec Works; 4.1 Security Associations; 4.4.1 The Security Policy Database (SPD)"
    kind: spec
    anchors:
      - quote: "a security gateway MUST support tunnel mode"
        supports: "Gateways must support tunnel mode"
      - quote: "the Security Parameters Index (SPI) by itself suffices to specify an SA"
        supports: "for unicast the SPI identifies the SA"
  - id: rfc3948
    title: "RFC 3948: UDP Encapsulation of IPsec ESP Packets"
    url: https://www.rfc-editor.org/rfc/rfc3948
    org: IETF
    published: 2005-01
    accessed: 2026-12-02
    section: "1 Introduction; 2.1 UDP-Encapsulated ESP Header Format"
    kind: spec
    anchors:
      - quote: "The UDP port numbers are the same as those used by IKE traffic"
        supports: "UDP-encapsulated ESP uses the same UDP port numbers as IKE (4500 per the RFC's port-4500 sections)"
      - quote: "So IKE traffic from Ari's laptop goes out on UDP <4500,4500>"
        supports: "In the RFC's example, IKE and UDP-encapsulated ESP use UDP port 4500"
  - id: rfc4459
    title: "RFC 4459: MTU and Fragmentation Issues with In-the-Network Tunneling"
    url: https://www.rfc-editor.org/rfc/rfc4459
    org: IETF
    author: P. Savola
    published: 2006-04
    accessed: 2026-12-02
    section: "1 Introduction; 3.2 Signalling the Lower MTU to the Sources"
    kind: spec
    anchors:
      - quote: "there is ample evidence that in IPv4, PMTUD is far from reliable due to, for example firewalls"
        supports: "PMTUD is far from reliable in IPv4 (firewalls dropping ICMP)"
  - id: wg-protocol
    title: "WireGuard: Protocol and Cryptography"
    url: https://www.wireguard.com/protocol/
    org: WireGuard
    accessed: 2026-12-02
    section: "Protocol overview"
    kind: official-docs
    anchors:
      - quote: "ChaCha20 for symmetric encryption, authenticated with Poly1305"
        supports: "primitives: ChaCha20-Poly1305"
      - quote: "Curve25519 for ECDH BLAKE2s for hashing and keyed hashing"
        supports: "primitives: Curve25519 (ECDH) and BLAKE2s (hashing)"
      - quote: "A 64bit counter is used, and cannot be wound backward"
        supports: "replay protection uses a 64-bit counter"
      - quote: "a window of roughly 2000 prior values"
        supports: "replay window of about 2,000"
  - id: wg-cryptokey
    title: "WireGuard: Cryptokey Routing"
    url: https://www.wireguard.com/#cryptokey-routing
    org: WireGuard
    accessed: 2026-12-02
    section: "Cryptokey Routing"
    kind: official-docs
    anchors:
      - quote: "when receiving packets, the list of allowed IPs behaves as a sort of access control list"
        supports: "AllowedIPs acts as the inbound source filter"
      - quote: "when sending packets, the list of allowed IPs behaves as a sort of routing table"
        supports: "AllowedIPs acts as the routing table when sending"
  - id: aws-vpn-quotas
    title: "AWS Site-to-Site VPN quotas"
    url: https://docs.aws.amazon.com/vpn/latest/s2svpn/vpn-limits.html
    org: AWS
    accessed: 2026-12-02
    section: "Maximum transmission unit (MTU)"
    kind: official-docs
    volatility: fast
    verify_by: 2027-06-05
    anchors:
      - quote: "Site-to-Site VPN supports a maximum transmission unit (MTU) of 1446 bytes and a corresponding maximum segment size (MSS) of 1406 bytes"
        supports: "AWS Site-to-Site VPN MTU 1446 and MSS 1406"
      - quote: "A Site-to-Site VPN connection does not support Path MTU Discovery."
        supports: "AWS Site-to-Site VPN has no Path MTU Discovery"
---

## Core ideas

- A tunnel is [encapsulation](glossary:encapsulation): the original IP packet becomes the payload of an outer packet. The outer headers consume part of the path MTU [@rfc4459].
- A VPN adds authentication and encryption to a tunnel. IPsec does it in the IP layer; WireGuard does it over UDP [@rfc4301] [@wg-protocol].
- Routing decides what enters the tunnel. In WireGuard, `AllowedIPs` is both the routing table and the inbound source filter [@wg-cryptokey].
- Most VPN problems are MTU, routes or overlapping ranges, not cryptography.

## Key mechanisms

- **IPsec modes.** Transport mode protects the payload of the original packet; tunnel mode wraps the whole inner packet in a new outer IP header. Security gateways must support tunnel mode [@rfc4301].
- **SAs and policy.** An SA is one-way, so bidirectional traffic needs a pair, identified for unicast by the SPI. The Security Policy Database picks DISCARD, BYPASS or PROTECT per packet [@rfc4301].
- **NAT traversal.** ESP can be wrapped in UDP, sharing port 4500 with IKE [@rfc3948].
- **WireGuard.** UDP only; Noise_IK handshake; silent to unauthenticated senders; each peer has public key plus `AllowedIPs` [@wg-protocol] [@wg-cryptokey].

## Facts worth remembering

| Fact | Value |
|---|---|
| UDP port for UDP-encapsulated ESP | 4500, the same port numbers as IKE traffic in this encapsulation [@rfc3948] |
| AWS Site-to-Site VPN MTU / MSS (as of 2026-12) | 1446 / 1406 bytes; no Path MTU Discovery [@aws-vpn-quotas] |
| WireGuard primitives | ChaCha20-Poly1305, Curve25519, BLAKE2s [@wg-protocol] |
| WireGuard replay window | 64-bit counter, window of about 2,000 [@wg-protocol] |

## Common misconceptions

- "VPN means all traffic is protected end to end." Only the tunnelled segment is (inference from the IPsec protected/unprotected boundary in [@rfc4301]).
- "Path MTU Discovery will sort out the MTU." ICMP is often dropped and PMTUD is far from reliable in IPv4 [@rfc4459].
- "MSS clamping is a clean fix." The RFC calls it a hack and it covers TCP only [@rfc4459].
- "Overlapping subnets are fine if the VPN is up." The route decision is by prefix, so overlap makes one side unreachable (derived from [longest-prefix match](glossary:longest-prefix-match)).

## Practical implications

- Choose tunnel MTU/MSS deliberately; test with large DF packets.
- Define which prefixes go in the tunnel (split versus full tunnel) explicitly.
- Keep address plans disjoint across sites ([IP addressing](topic:ip-addressing)).
- Behind NAT you need UDP 4500 (IPsec) or the configured UDP port (WireGuard) open outbound.

## Terminology

| Term | Meaning |
|---|---|
| ESP | IPsec Encapsulating Security Payload, carries encrypted data |
| SA / SPI | One-way security association and its identifier |
| Split tunnel | Only selected prefixes enter the tunnel |
| Cryptokey routing | WireGuard peer selection by key and AllowedIPs |
