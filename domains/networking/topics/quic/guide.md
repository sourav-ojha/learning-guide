---
domain: networking
topic: quic
type: guide
title: QUIC
updated: 2026-12-02
references:
  - id: rfc9000
    title: "RFC 9000: QUIC: A UDP-Based Multiplexed and Secure Transport"
    url: https://www.rfc-editor.org/rfc/rfc9000
    org: IETF
    accessed: 2026-12-02
    section: "1 Overview; 2.1 Stream Types and Identifiers; 4.1 Data Flow Control; 5.1 Connection ID; 7 Cryptographic and Transport Handshake; 8.1 Address Validation; 9 Connection Migration; 10.1 Idle Timeout; 10.3 Stateless Reset"
    kind: spec
    anchors:
      - quote: "clients must ensure that UDP datagrams containing Initial packets have UDP payloads of at least 1200 bytes"
        supports: "Client Initial datagrams must carry at least 1200 bytes of UDP payload"
      - quote: "an endpoint must limit the amount of data it sends to the unvalidated address to three times the amount of data received from that address"
        supports: "before address validation a server sends no more than three times the bytes received"
      - quote: "a server in a deployment that does not implement a solution to maintain connection continuity when the client address changes should indicate that migration is not supported"
        supports: "servers without a connection-continuity solution should set disable_active_migration"
      - quote: "this version of QUIC does not allow servers to migrate"
        supports: "only clients migrate in version 1"
      - quote: "This leads to two levels of data flow control in QUIC"
        supports: "Flow control has two levels, per stream and per connection"
      - quote: "Senders MUST NOT send data in excess of either limit."
        supports: "a sender must not exceed either flow control limit"
      - quote: "Connection IDs are independently selected by endpoints; each endpoint selects the connection IDs that its peer uses."
        supports: "Each endpoint picks the IDs its peer must use"
  - id: rfc9001
    title: "RFC 9001: Using TLS to Secure QUIC"
    url: https://www.rfc-editor.org/rfc/rfc9001
    org: IETF
    accessed: 2026-12-02
    section: "4 Carrying TLS Messages; 4.6 0-RTT; 5 Packet Protection; 8.1 Protocol Negotiation; 9.2 Replay Attacks with 0-RTT"
    kind: spec
    anchors:
      - quote: "Unless another mechanism is used for agreeing on an application protocol, endpoints MUST use ALPN for this purpose"
        supports: "ALPN is required unless another mechanism agrees the application protocol"
      - quote: "disabling 0-RTT entirely is the most effective defense against replay attack"
        supports: "disabling 0-RTT is the most effective defence against replay"
      - quote: "these packets are not considered to have confidentiality or integrity protection"
        supports: "Initial packets give no real confidentiality"
  - id: rfc9002
    title: "RFC 9002: QUIC Loss Detection and Congestion Control"
    url: https://www.rfc-editor.org/rfc/rfc9002
    org: IETF
    accessed: 2026-12-02
    section: "6 Loss Detection; 7 Congestion Control; 7.2 Initial and Minimum Congestion Window"
    kind: spec
    anchors:
      - quote: "pto = smoothed_rtt + max(4*rttvar, kGranularity) + max_ack_delay"
        supports: "probe timeout formula"
      - quote: "expressed as an RTT multiplier, is 9/8"
        supports: "recommended time threshold for loss is 9/8 RTT"
      - quote: "The RECOMMENDED initial value for the packet reordering threshold"
        supports: "recommended packet threshold is 3 (implementations should not use less)"
      - quote: "endpoints should use an initial congestion window of ten times the maximum datagram size"
        supports: "initial window is ten datagrams (a recommendation)"
      - quote: "limiting the window to the larger of 14,720 bytes or twice the maximum datagram size"
        supports: "initial window cap is the larger of 14,720 bytes or two datagrams"
      - quote: "a sender-side congestion controller for QUIC similar to TCP NewReno"
        supports: "specified controller is similar to NewReno"
  - id: rfc9308
    title: "RFC 9308: Applicability of the QUIC Transport Protocol"
    url: https://www.rfc-editor.org/rfc/rfc9308
    org: IETF
    accessed: 2026-12-02
    section: "2 The Necessity of Fallback; 3.2 Session Resumption versus Keep-Alive; 4.5 Stream Limit Commitments; 11 Information Exposure and the Connection ID; 11.1 Server-Generated Connection ID; 11.2 Mitigating Timing Linkability with Connection ID Migration"
    kind: spec
    anchors:
      - quote: "UDP applications can assume that any NAT binding or other state entry can expire after just thirty seconds of inactivity"
        supports: "NAT UDP state can expire after about 30 s idle"
      - quote: "there is no mechanism to reduce limits"
        supports: "stream limits cannot be reduced"
      - quote: "routing infrastructure (in particular, load balancers) uses the address/port 4-tuple to direct traffic"
        supports: "some QUIC connections are not robust to NAT rebinding because load balancers use the 4-tuple"
      - quote: "Servers behind load balancers may need to change the connection ID during the handshake, encoding the identity of the server"
        supports: "servers encode server identity in connection IDs to support stateless load balancing"
      - quote: "of networks block all UDP traffic, though there is little evidence of other forms of systematic disadvantage"
        supports: "some networks block UDP, so a TCP path is kept"
---

## Why it matters

QUIC is the transport under HTTP/3. It exists because TCP and TLS are separate layers: a lost segment stalls every multiplexed stream, setup costs a TCP handshake plus a TLS handshake, and a connection dies when the client's address changes. Operating it means different firewall, load balancer and debugging habits.

## The 80/20

- **One handshake, not two.** TLS 1.3 handshake messages travel inside QUIC, so transport and crypto setup complete together [@rfc9001].
- **Streams are a transport feature.** Loss on one stream delays only that stream [@rfc9000].
- **Connection IDs, not addresses, identify connections.** That enables migration; load balancers that route on the address/port 4-tuple can break it, so deployments encode routing information in server-chosen connection IDs (inference from [@rfc9308]) [@rfc9000][@rfc9308].
- **Everything but the first bytes is encrypted**, including most transport metadata; on-path debugging with packet captures gets harder [@rfc9308].
- **UDP must work end to end.** Some networks block it, so clients keep a TCP path [@rfc9308].

Defer: header formats, packet protection key schedule, ACK encoding, version negotiation, multipath.

## How it works

### Streams and flow control

Stream IDs are 62-bit integers; the least significant bit says who opened the stream, the next whether it is unidirectional [@rfc9000]. Flow control has two levels, per stream and per connection, and a sender must not exceed either [@rfc9000]. Stream concurrency is bounded by MAX_STREAMS; the limit cannot be reduced, so graceful shutdown is left to the application, as HTTP/3 does with GOAWAY [@rfc9308]. Unlike TCP, "a byte stream" is per stream, and application messages with interdependent streams can deadlock if flow-control limits are poorly sized [@rfc9308].

### Handshake

```
client                                   server
 | Initial (CRYPTO: ClientHello), >=1200B |
 |--------------------------------------->|
 | Initial + Handshake (ServerHello,      |
 |   EncryptedExtensions, Finished)       |
 |<---------------------------------------|
 | Handshake (Finished), 1-RTT data       |
 |--------------------------------------->|
```

TLS bytes travel in CRYPTO frames and QUIC's own packet protection replaces TLS record protection [@rfc9001]. Four encryption levels exist (Initial, 0-RTT, Handshake, 1-RTT) [@rfc9001]. Initial packets use keys derived from the client's first Destination Connection ID, so they give no real confidentiality [@rfc9001]. Client Initial datagrams must carry at least 1200 bytes of UDP payload, and until the client's address is validated a server sends no more than three times the bytes received, which bounds amplification [@rfc9000]. Endpoints must use ALPN unless another mechanism agrees the application protocol [@rfc9001].

0-RTT lets a client send application data in its first flight using a prior session's parameters, but TLS cannot fully prevent replay; the application must define what is safe to send, and disabling 0-RTT is the most effective defence [@rfc9001]. Practical rule: only idempotent requests (derived).

### Connection IDs and migration

Each endpoint picks the IDs its peer must use; packets with a non-zero-length ID are matched to connections by that ID, not the address [@rfc9000]. After a client's address changes, it probes the new path, and the server validates it before fully moving traffic [@rfc9000]. Only clients migrate in version 1 [@rfc9000]. Servers behind simple load balancers that cannot keep routing consistent should set disable_active_migration [@rfc9000].

### Loss recovery and congestion control

An unacknowledged in-flight packet is declared lost when it was sent a packet threshold before an acknowledged packet or long enough ago; the recommended packet threshold is 3 and the recommended time threshold is 9/8 of the RTT [@rfc9002]. The probe timeout is smoothed_rtt plus max(4 x rttvar, kGranularity) plus max_ack_delay, and it sends probes rather than declaring loss [@rfc9002]. The specified controller resembles NewReno, but senders may use another such as CUBIC [@rfc9002]. Endpoints should use an initial window of ten datagrams, limited to the larger of 14,720 bytes or two datagrams [@rfc9002]. Because this logic is in the application's QUIC library, congestion behaviour varies by implementation (derived; see [TCP congestion control](topic:tcp-congestion-control)).

## Practical examples

Worked (derived from RFC 9002 numbers): with max_datagram_size 1,200 bytes the initial window is min(12,000, max(14,720, 2,400)) = 12,000 bytes, i.e. 10 packets.

Detect support (output shape illustrative):

```bash
curl --http3 -sI https://example.com | head -1   # HTTP/3 200
curl -sI https://example.com | grep -i alt-svc   # alt-svc: h3=":443"
# capture only QUIC on the wire:
tcpdump -ni any 'udp port 443'
```

Load balancing: encode a server identifier inside server-chosen connection IDs so a stateless balancer can route all packets of a connection to the same backend, even after the client address changes [@rfc9308].

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Clients never use HTTP/3 | UDP/443 blocked by firewall or network | UDP capture shows no replies; TCP works [@rfc9308] |
| Connections break after client IP/port change | 4-tuple hashing at L4 balancer | requests land on different backends [@rfc9308] |
| Long-idle connections die | NAT UDP state expired (about 30 s cited) | succeeds with keep-alive PING [@rfc9308] |
| Handshake stalls for large server flight | amplification limit before address validation | server sends limited bytes before client replies [@rfc9000] |
| Replayed non-idempotent request | 0-RTT accepted for unsafe requests | server logs show duplicates [@rfc9001] |

## Trade-offs

- **Enable QUIC:** better behaviour on lossy or mobile paths and faster setup; costs UDP policy work, CPU (user-space crypto and packetisation, reported commonly, not in the RFCs) and weaker tooling.
- **0-RTT:** saves a round trip, adds replay risk [@rfc9001].
- **Connection migration vs simple L4 balancing:** supporting migration needs ID-aware routing; otherwise disable it [@rfc9000].
- **Retry packets** can redirect a connection to another server in a pool [@rfc9308]; they add a round trip to the handshake (derived).

## Troubleshooting

1. Confirm the server advertises `h3` (Alt-Svc) and UDP/443 is open end to end.
2. Force each protocol (`--http3`, `--http2`) to see if only QUIC fails.
3. Capture UDP/443; look for Initial packets sent but no response (blocked) vs handshake completing (app issue).
4. Check balancer routing: do packets for one connection reach one backend?
5. Use endpoint-side logs; packet contents are encrypted [@rfc9308].

## Related topics

- [HTTP versions](topic:http-versions): HTTP/3 is HTTP over QUIC.
- [UDP](topic:udp): the substrate.
- [TLS](topic:tls): the handshake QUIC embeds.
- [TCP congestion control](topic:tcp-congestion-control): comparison point.
- [Load balancing](topic:load-balancing): connection-ID routing.
- Defer: version negotiation, multipath, packet number encryption.
