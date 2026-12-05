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
  - id: rfc3948
    title: "RFC 3948: UDP Encapsulation of IPsec ESP Packets"
    url: https://www.rfc-editor.org/rfc/rfc3948
    org: IETF
    published: 2005-01
    accessed: 2026-12-02
    section: "1 Introduction; 2.1 UDP-Encapsulated ESP Header Format"
    kind: spec
  - id: rfc4459
    title: "RFC 4459: MTU and Fragmentation Issues with In-the-Network Tunneling"
    url: https://www.rfc-editor.org/rfc/rfc4459
    org: IETF
    author: P. Savola
    published: 2006-04
    accessed: 2026-12-02
    section: "1 Introduction; 3.2 Signalling the Lower MTU to the Sources"
    kind: spec
  - id: wg-protocol
    title: "WireGuard: Protocol and Cryptography"
    url: https://www.wireguard.com/protocol/
    org: WireGuard
    accessed: 2026-12-02
    section: "Protocol overview"
    kind: official-docs
  - id: wg-cryptokey
    title: "WireGuard: Cryptokey Routing"
    url: https://www.wireguard.com/#cryptokey-routing
    org: WireGuard
    accessed: 2026-12-02
    section: "Cryptokey Routing"
    kind: official-docs
  - id: aws-vpn-quotas
    title: "AWS Site-to-Site VPN quotas"
    url: https://docs.aws.amazon.com/vpn/latest/s2svpn/vpn-limits.html
    org: AWS
    accessed: 2026-12-02
    section: "Maximum transmission unit (MTU)"
    kind: official-docs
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

The outer headers use bytes. A packet that fit the link may not fit once wrapped; the sender must use smaller packets or the packet is fragmented, which RFC 4459 describes as costly and fragile [@rfc4459]. Path MTU Discovery relies on ICMP, which firewalls often drop, and the tunnel endpoint has extra work to relay the error [@rfc4459]. MSS clamping reduces TCP segment size at the tunnel endpoint; the RFC calls it a hack and notes it does nothing for UDP [@rfc4459]. AWS, for example, states 1446 MTU / 1406 MSS for Site-to-Site VPN, says some algorithms reduce this, and says PMTUD is unsupported [@aws-vpn-quotas].

### IPsec

IPsec has two modes. In tunnel mode, ESP protects the entire inner packet under a new outer header; transport mode protects only the next-layer payload. Gateways must support tunnel mode [@rfc4301]. Each SA is one-way, so a session uses a pair; for unicast the SPI identifies it [@rfc4301]. The SPD is an ordered list of selectors (addresses, protocol, ports) with action DISCARD, BYPASS or PROTECT, and inbound traffic matching nothing is discarded [@rfc4301]. A selector mismatch between the two ends is a classic cause of a tunnel that is "up" but passes no traffic (inference from the SPD model, not stated in the RFC).

NAT breaks bare ESP usage, so ESP is encapsulated in UDP using port 4500, shared with IKE, which needs only one NAT mapping [@rfc3948].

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

`AllowedIPs = 0.0.0.0/0` sends everything through the peer (full tunnel). A list of internal prefixes is a split tunnel: internet traffic stays local and only listed prefixes are protected [@wg-cryptokey]. Split is cheaper and faster but leaves the device exposed on its local network.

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
| Drops after idle behind NAT | NAT mapping expired | Needs keepalives; NAT-T keepalive exists in RFC 3948 section 2.3 (not read in full here) |
| Handshake never completes | UDP blocked or wrong endpoint | Packet capture on the endpoint |

## Trade-offs

| Option | Gain | Cost |
|---|---|---|
| IPsec | Broad support in routers, cloud gateways | Complex policy and negotiation |
| WireGuard | Small, simple config, silent to scanners [@wg-protocol] | Static AllowedIPs model; fewer built-in features |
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
