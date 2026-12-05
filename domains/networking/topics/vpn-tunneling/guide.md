---
domain: networking
topic: vpn-tunneling
type: guide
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
      - quote: "The SPD contains an ordered list of these entries"
        supports: "SPD is an ordered list of entries with action BYPASS, DISCARD or PROTECT"
  - id: rfc3948
    title: "RFC 3948: UDP Encapsulation of IPsec ESP Packets"
    url: https://www.rfc-editor.org/rfc/rfc3948
    org: IETF
    published: 2005-01
    accessed: 2026-12-02
    section: "1 Introduction; 2.1 UDP-Encapsulated ESP Header Format"
    kind: spec
    anchors:
      - quote: "only one NAT mapping in the NAT; no need to send separate IKE keepalives"
        supports: "IKE and UDP-encapsulated ESP share ports so only one NAT mapping is needed"
      - quote: "encapsulate and decapsulate ESP packets inside UDP packets for traversing Network Address Translators"
        supports: "ESP is encapsulated in UDP for NAT traversal"
      - quote: "The UDP port numbers are the same as those used by IKE traffic"
        supports: "UDP-encapsulated ESP uses the same UDP port numbers as IKE"
      - quote: "IKE Header Format for Port 4500"
        supports: "RFC 3948 section 2.2 names port 4500 for IKE in the UDP-encapsulation format"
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
      - quote: "or rather a \"hack\", the TCP packets' Maximum Segment Size (MSS) is reduced by tunnel endpoints"
        supports: "MSS clamping is called a hack"
  - id: wg-protocol
    title: "WireGuard: Protocol and Cryptography"
    url: https://www.wireguard.com/protocol/
    org: WireGuard
    accessed: 2026-12-02
    section: "Protocol overview"
    kind: official-docs
    anchors:
      - quote: "the server does not even respond at all to an unauthorized client; it is silent and invisible"
        supports: "unauthenticated senders get no reply"
  - id: wg-cryptokey
    title: "WireGuard: Cryptokey Routing"
    url: https://www.wireguard.com/#cryptokey-routing
    org: WireGuard
    accessed: 2026-12-02
    section: "Cryptokey Routing"
    kind: official-docs
    anchors:
      - quote: "if its source IP is 10.10.10.230, then it's allowed onto the interface; otherwise it's dropped"
        supports: "inbound inner source must be in the peer's AllowedIPs or it is dropped"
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
---

## Why it matters

Site-to-site links, remote access and cloud hybrid connectivity all rely on tunnels. They explain mysteries such as "ping works, SSH stalls" (MTU) and "one office is unreachable" (overlapping ranges).

## The 80/20

- A tunnel nests one packet inside another, so usable MTU shrinks by the outer headers; large packets break first [@rfc4459].
- IPsec is a framework (policies, SAs, keys, modes). WireGuard is a small fixed design. Operationally, WireGuard has fewer knobs; IPsec has broad interoperability with router and cloud gear.
- What enters the tunnel is a routing decision, written as routes (IPsec policy or routes) or `AllowedIPs` (WireGuard) [@rfc4301] [@wg-cryptokey].
- Overlapping address ranges between the two ends cannot be fixed by the VPN itself ([IP addressing](topic:ip-addressing)).
- Diagnose with a large packet with DF set and with routes on both ends.

Defer: IKE negotiation details, certificates and PKI for VPN, post-quantum options.

## How it works

### Encapsulation and MTU

```
original:   [IP][TCP][data]
tunnelled:  [outer IP][tunnel hdr(s)][IP][TCP][data]
```

The outer headers use bytes. A packet that fit the link may not fit once wrapped; the sender must use smaller packets or the packet is fragmented, which RFC 4459 calls highly problematic (header overhead, computation, reassembly buffering) [@rfc4459]. Path MTU Discovery relies on ICMP, and RFC 4459 reports that in IPv4 it is far from reliable because firewalls and other boxes drop ICMP; using it for a tunnel also requires the endpoint to adjust the tunnel MTU and originate its own ICMP error [@rfc4459]. MSS clamping reduces TCP segment size at the tunnel endpoint; the RFC calls it a hack and notes it does nothing for UDP [@rfc4459]. As of 2026-12, AWS states a Site-to-Site VPN maximum of 1446 bytes MTU / 1406 bytes MSS, says some algorithms reduce this, and says PMTUD is unsupported [@aws-vpn-quotas].

### IPsec

IPsec has two modes. In tunnel mode, ESP protects the entire inner packet under a new outer header; transport mode protects only the next-layer payload. Gateways must support tunnel mode [@rfc4301]. Each SA is one-way, so a session uses a pair; for unicast the SPI identifies it [@rfc4301]. The SPD is an ordered list of selectors (addresses, protocol, ports) with action DISCARD, BYPASS or PROTECT, and every SPD SHOULD end with a final entry that discards anything otherwise unmatched [@rfc4301]. A selector mismatch between the two ends is a classic cause of a tunnel that is "up" but passes no traffic (inference from the SPD model, not stated in the RFC).

To traverse NATs, ESP is encapsulated in UDP using the same port numbers as IKE (4500, per the RFC's section 2.2 heading), which needs only one NAT mapping [@rfc3948]. That bare ESP has no ports for a NAT to map is an inference.

### WireGuard

Each interface has a private key and a list of peers, each with a public key and `AllowedIPs`. Outbound: the destination picks the peer whose AllowedIPs contains it; no match means drop. Inbound: after decryption, the inner source must lie in that peer's AllowedIPs or the packet is dropped [@wg-cryptokey]. The transport is UDP with a Noise_IK handshake; unauthenticated senders get no reply [@wg-protocol].

```
[Interface]
PrivateKey = <key>
[Peer]
PublicKey = <peer-key>
Endpoint = vpn.example.net:51820
AllowedIPs = 10.20.0.0/16
```

(Config shape from the WireGuard docs [@wg-cryptokey]; values are examples.)

### Split versus full tunnel

`AllowedIPs = 0.0.0.0/0` sends everything through the peer (full tunnel) [@wg-cryptokey]. A list of internal prefixes is a split tunnel (inference: AllowedIPs acts as the routing table, so only those prefixes go to the peer and the rest stays local). Split is cheaper and faster but leaves the device exposed on its local network (inference).

## Practical examples

Find the working MTU (Linux, illustrative; the flags are standard `ping`):

```
ping -M do -s 1400 10.20.0.5     # -s is payload; +28 bytes headers
ping -M do -s 1372 10.20.0.5
```

Derived calculation: with a 1446 MTU, a TCP MSS of 1406 leaves 40 bytes for IP and TCP headers [@aws-vpn-quotas] (the arithmetic of the two quoted figures).

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Ping fine, SSH or HTTPS stalls | MTU/PMTUD blackhole | DF-set pings of increasing size [@rfc4459] |
| Tunnel up, no traffic | Selectors/AllowedIPs or routes do not cover the traffic | Check SPD or AllowedIPs, then routes [@rfc4301] [@wg-cryptokey] |
| Works for some subnets only | Overlap with local ranges | Compare prefixes |
| Drops after idle behind NAT | NAT mapping expired | Keepalives needed (inference); RFC 3948 section 2.3 defines a NAT-keepalive packet |
| Handshake never completes | UDP blocked or wrong endpoint | Packet capture on the endpoint |

## Trade-offs

| Option | Gain | Cost |
|---|---|---|
| IPsec | Broad support in routers, cloud gateways | Complex policy and negotiation |
| WireGuard | Small, simple config, silent to unauthenticated senders [@wg-protocol] | Static AllowedIPs model; fewer built-in features |
| Full tunnel | Central policy | Throughput and latency through the gateway |
| Split tunnel | Efficiency | Weaker protection for non-tunnelled traffic |

## Troubleshooting

1. Is the tunnel established? Check handshake or SA state.
2. Do routes on both ends point the prefix at the tunnel?
3. Do selectors or AllowedIPs include the source and destination?
4. Test with DF-set pings of different sizes; lower MTU or clamp MSS.
5. Check address overlap and firewall rules for UDP.

## Related topics

- [Connecting cloud networks](topic:cloud-connectivity): VPN as a hybrid link.
- [BGP](topic:bgp): dynamic route exchange over a tunnel.
- [Zero trust](topic:zero-trust): replaces network location with identity.
- Defer: IKEv2 exchanges and cryptographic detail.
