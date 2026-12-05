---
domain: networking
topic: icmp-mtu
type: guide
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
    anchors:
      - quote: "The internet header plus the first 64 bits of the original datagram's data"
        supports: "ICMP errors carry the original IP header plus first 64 bits of the datagram"
      - quote: "no ICMP messages are sent about ICMP messages"
        supports: "No ICMP error is generated about another ICMP error"
  - id: rfc1191
    title: "RFC 1191: Path MTU Discovery"
    url: https://www.rfc-editor.org/rfc/rfc1191
    org: IETF
    accessed: 2026-12-02
    section: "2 Protocol overview; 3 Host specification"
    kind: spec
    anchors:
      - quote: "MUST NOT be done less than 5 minutes after a Datagram Too Big message"
        supports: "PMTU increase probe no sooner than 5 minutes after a too-big message"
      - quote: "We recommend setting these timers at twice their minimum values (10 minutes and 2 minutes, respectively)"
        supports: "10 minutes recommended before probing upward"
  - id: rfc8201
    title: "RFC 8201: Path MTU Discovery for IP version 6"
    url: https://www.rfc-editor.org/rfc/rfc8201
    org: IETF
    accessed: 2026-12-02
    section: "1 Introduction; 3 Protocol Overview; 4 Protocol Requirements; 6 Security"
    kind: spec
    anchors:
      - quote: "correctly but then hang when data is transferred"
        supports: "Black hole: handshake works, data transfer hangs when ICMPv6 is blocked"
      - quote: "must not be done less than 5 minutes after a Packet Too Big message has been received"
        supports: "IPv6 PMTU increase probe no sooner than 5 minutes after Packet Too Big"
  - id: rfc4821
    title: "RFC 4821: Packetization Layer Path MTU Discovery"
    url: https://www.rfc-editor.org/rfc/rfc4821
    org: IETF
    accessed: 2026-12-02
    section: "1 Introduction; 2 Overview"
    kind: spec
    anchors:
      - quote: "it does not depend on the delivery of ICMP messages"
        supports: "PLPMTUD does not depend on ICMP delivery"
      - quote: "The isolated loss of a probe packet (with or without an ICMP Packet Too Big message) is treated as an indication of an MTU limit, and not as a congestion indicator"
        supports: "isolated probe loss is treated as an MTU limit"
  - id: rfc6691
    title: "RFC 6691: TCP Options and Maximum Segment Size (MSS)"
    url: https://www.rfc-editor.org/rfc/rfc6691
    org: IETF
    accessed: 2026-12-02
    section: "2 The Short Statement"
    kind: spec
    anchors:
      - quote: "where FixedTCPhdrsize is 20, and FixedIPhdrsize is 20 for IPv4 and 40 for IPv6"
        supports: "MSS = MTU minus fixed headers: 40 bytes IPv4, 60 bytes IPv6"
---

## Why it matters

The classic production symptom: a service works for health checks and small responses, then hangs on a large response or upload, usually after a VPN, tunnel or overlay was introduced. It is almost always an MTU problem hidden by filtered ICMP. ICMP is also what ping and traceroute rely on, and both lie in predictable ways.

## The 80/20

- ICMP is the control channel of IP. RFC 792 defines the echo exchange and the Time Exceeded message [@rfc792]; ping and traceroute build on these (inference: the RFC names neither tool).
- Each link has an MTU; the path MTU is the minimum. Senders find it by setting DF and listening for ICMP "too big" errors [@rfc1191].
- Filtering those ICMP errors creates a black hole: handshake and small packets pass, large ones vanish, the connection hangs [@rfc8201].
- Tunnels cost header bytes. Lower the MTU or clamp the MSS at the tunnel.
- Confirm with DF-set pings of increasing size and a packet capture. Fix by allowing the ICMP error, clamping MSS, or fixing the MTU.

Defer: fragment reassembly internals, IPv6 extension headers, PLPMTUD implementation details.

## How it works

### ICMP basics

ICMP rides inside IP. Echo is type 8, the reply type 0, matched by identifier and sequence number [@rfc792]. Errors (Destination Unreachable type 3, Time Exceeded type 11) carry the original IP header plus the first 64 bits of the offending datagram, which is enough to find the TCP or UDP ports and identify the socket; no error is generated about another ICMP error [@rfc792].

### What ping and traceroute measure

Ping measures round-trip reachability for echo packets on that path, nothing else. A reply says nothing about whether TCP port 443 is open, and no reply may only mean echo is filtered, or rate-limited (derivation). Traceroute sends packets with increasing TTL and reads the Time Exceeded replies [@rfc792]. Hops that show `* * *` often just do not answer; the reply may take a different return path from the forward one, so a hop's latency reflects the router's willingness to generate ICMP, not forwarding speed (derivation from how TTL expiry works).

### MTU, MSS and overhead

The IP packet must fit the link MTU. TCP advertises an MSS in its SYN; compute it as the MTU minus fixed IP and TCP headers, 40 bytes for IPv4 and 60 for IPv6, and options reduce the data per segment further [@rfc6691]. On a 1500-byte link the MSS is therefore 1460 over IPv4 (derivation from [@rfc6691]).

Tunnels add outer headers, so inner packets must be smaller. Worked derivation with an invented overhead: a tunnel adding 50 bytes over a 1500-byte link gives an inner MTU of 1450 and an MSS of 1410 for IPv4. Real overhead depends on the encapsulation; look it up for yours.

### Path MTU discovery

IPv4: the sender sets DF and starts at its first-hop MTU. A router that cannot forward replies with Destination Unreachable, code 4, "fragmentation needed and DF set", carrying its next-hop MTU. The sender lowers its estimate, and may probe upward after 5 minutes at the earliest (10 recommended) [@rfc1191][@rfc792].

IPv6: there is no DF bit and routers do not fragment in transit. A router that cannot forward discards the packet and returns ICMPv6 Packet Too Big [@rfc8201]. The RFC warns that blocked ICMPv6 produces black-hole connections [@rfc8201].

### The black hole

If the too-big message never arrives, the sender keeps sending full-size packets that are dropped. Handshake packets are small, so the connection opens; then data transfer hangs [@rfc8201]. PLPMTUD avoids this dependence by probing with packets of increasing size and treating isolated probe loss as an MTU limit [@rfc4821]. Whether your OS enables it is implementation-specific; check your kernel's documentation.

## Practical examples

DF-set ping, size is payload (output shape illustrative; flags are Linux iputils, check your platform):

```
$ ping -M do -s 1472 203.0.113.10     # 1472 + 8 ICMP + 20 IP = 1500
PING 203.0.113.10 ... 1472(1500) bytes of data.
ping: local error: message too long, mtu=1450       # illustrative
```

Binary-search the size to find the path MTU. Capture the exchange to see whether a code 4 or Packet Too Big arrives:

```
tcpdump -ni any 'icmp[icmptype]==3 or icmp6[icmp6type]==2'
```

Clamp MSS on a Linux gateway (practice; verify against your firewall docs):

```
iptables -t mangle -A FORWARD -p tcp --tcp-flags SYN,RST SYN -j TCPMSS --clamp-mss-to-pmtu
```

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Connect works, `curl` of a large body hangs | PMTU black hole [@rfc8201] | DF ping size sweep; no ICMP seen in capture |
| Works from office, hangs through VPN | Tunnel overhead | Interface MTU on the tunnel; large DF ping fails |
| Traceroute stops at a hop but traffic flows | Router does not send Time Exceeded | Later hops appear, or TCP traceroute reaches the target |
| Ping works, app fails | Different protocol or port is blocked | Test the actual port with `nc` or `curl` |
| IPv6 only fails on large packets | Packet Too Big filtered [@rfc8201] | Capture and compare with IPv4 |

## Trade-offs

- Allow ICMP types needed for PMTUD rather than blocking all ICMP; the cost is a bit more attack surface to rate-limit.
- Clamp MSS: fixes TCP across tunnels without relying on ICMP, but does not help UDP or non-TCP protocols.
- Lower interface MTU everywhere: simple and uniform, but wastes capacity on paths that could carry more.
- Rely on PLPMTUD: robust against filtering, but probing costs a few packets and depends on stack support [@rfc4821].

## Troubleshooting

1. Do small requests work and large ones hang? Suspect MTU first.
2. Run a DF ping sweep to the destination; record the largest size that passes.
3. Compare with interface MTUs along your side (tunnel, overlay) and subtract.
4. Capture on the sender for ICMP type 3 code 4 or ICMPv6 type 2; none present while drops occur means filtering.
5. Allow the ICMP error, clamp MSS, or lower the MTU, then retest.
6. For general method, see [troubleshooting method](topic:troubleshooting-method).

## Related topics

- [TCP](topic:tcp): the MSS option and retransmit stalls.
- [IP routing](topic:ip-routing): where the TTL and next-hop decisions happen.
- [NAT](topic:nat): AWS NAT gateways do not support fragmented TCP or ICMP.
- [Troubleshooting method](topic:troubleshooting-method): where this check sits in a layered procedure.
- Defer: VPN tunneling and overlay networks, fragmentation reassembly.
