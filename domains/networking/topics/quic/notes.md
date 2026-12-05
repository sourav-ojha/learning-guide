---
domain: networking
topic: quic
type: notes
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
      - quote: "this handshake could consist of as few as four UDP datagrams"
        supports: "1-RTT handshake can complete in as few as four UDP datagrams"
      - quote: "clients must ensure that UDP datagrams containing Initial packets have UDP payloads of at least 1200 bytes"
        supports: "client Initials are padded to at least 1200 bytes"
      - quote: "an endpoint must limit the amount of data it sends to the unvalidated address to three times the amount of data received from that address"
        supports: "before validation a server sends at most 3x the bytes it received"
      - quote: "the client populates the Destination Connection ID field with an unpredictable value. This Destination Connection ID must be at least 8 bytes in length"
        supports: "client's first Destination Connection ID is at least 8 bytes and unpredictable"
      - quote: "The least significant bit (0x01) of the stream ID identifies the initiator of the stream"
        supports: "stream ID low bit = initiator"
      - quote: "this version of QUIC does not allow servers to migrate"
        supports: "only clients migrate in QUIC v1"
  - id: rfc9001
    title: "RFC 9001: Using TLS to Secure QUIC"
    url: https://www.rfc-editor.org/rfc/rfc9001
    org: IETF
    accessed: 2026-12-02
    section: "4 Carrying TLS Messages; 4.6 0-RTT; 5 Packet Protection; 8.1 Protocol Negotiation; 9.2 Replay Attacks with 0-RTT"
    kind: spec
    anchors:
      - quote: "Unless another mechanism is used for agreeing on an application protocol, endpoints must use ALPN for this purpose"
        supports: "ALPN is required unless another mechanism is used"
      - quote: "endpoints must immediately close a connection"
        supports: "ALPN failure closes the connection"
      - quote: "code 0x0178; see Section 4.8) if an application protocol is not negotiated"
        supports: "no_application_protocol is error code 0x0178"
      - quote: "disabling 0-RTT entirely is the most effective defense against replay attack"
        supports: "most effective defence against 0-RTT replay is disabling it"
  - id: rfc9002
    title: "RFC 9002: QUIC Loss Detection and Congestion Control"
    url: https://www.rfc-editor.org/rfc/rfc9002
    org: IETF
    accessed: 2026-12-02
    section: "6 Loss Detection; 7 Congestion Control; 7.2 Initial and Minimum Congestion Window"
    kind: spec
    anchors:
      - quote: "The recommended initial value for the packet reordering threshold (kPacketThreshold) is 3"
        supports: "recommended initial packet threshold of 3"
      - quote: "expressed as an RTT multiplier, is 9/8"
        supports: "recommended time threshold is 9/8 RTT"
      - quote: "endpoints should use an initial congestion window of ten times the maximum datagram size"
        supports: "initial window 10 x max_datagram_size (recommended)"
      - quote: "limiting the window to the larger of 14,720 bytes or twice the maximum datagram size"
        supports: "initial window cap max(14,720 bytes, 2 x max_datagram_size)"
      - quote: "quic therefore recommends that the minimum congestion window be two packets"
        supports: "minimum window recommended 2 x max_datagram_size"
      - quote: "a sender-side congestion controller for QUIC similar to TCP NewReno"
        supports: "specified controller is NewReno-like"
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
      - quote: "might not be robust to NAT rebinding because the routing infrastructure (in particular, load balancers) uses the address/port 4-tuple to direct traffic"
        supports: "connections routed by 4-tuple may not survive NAT rebinding"
      - quote: "need to ensure that this infrastructure consistently routes packets to the server instance that has the connection state, even if addresses, ports, or connection IDs change"
        supports: "load balancers must route consistently despite address changes"
      - quote: "One method of achieving this involves encoding routing information into the connection ID"
        supports: "one method: encode routing info in the connection ID"
      - quote: "of networks block all UDP traffic, though there is little evidence of other forms of systematic disadvantage"
        supports: "UDP may be blocked"
      - quote: "must either be prepared to accept connectivity failure on such networks or be engineered to fall back to some other transport protocol"
        supports: "applications need a fallback transport; for HTTP it is TLS over TCP"
---

## Core ideas

- QUIC is a secure, multiplexed transport carried in UDP datagrams; TLS 1.3 is built into the handshake [@rfc9000][@rfc9001].
- Streams are independent in the transport, so loss on one does not block delivery on others (contrast with [TCP](topic:tcp) carrying [HTTP/2](topic:http-versions)).
- A connection is identified by connection IDs, not the 4-tuple, which allows migration across networks [@rfc9000].
- Loss recovery and congestion control run in the QUIC stack (user space in most implementations); the specified controller is NewReno-like and a sender can choose another [@rfc9002].
- Operationally: UDP may be blocked, load balancers must keep routing consistent when addresses change, and encrypted headers reduce on-path visibility [@rfc9308].

## Key mechanisms

- Handshake: TLS messages ride in CRYPTO frames; no TLS records. Four encryption levels: Initial, 0-RTT, Handshake, 1-RTT [@rfc9001].
- Minimum 1-RTT handshake can complete in as few as four UDP datagrams [@rfc9000].
- Flow control at stream and connection level; stream concurrency set by MAX_STREAMS [@rfc9000].
- Address validation: before validation a server sends at most 3x the bytes it received; client Initials are padded to at least 1200 bytes [@rfc9000].
- Migration: only clients migrate in QUIC v1; new path is validated first [@rfc9000].

## Facts worth remembering

- Stream IDs: 62-bit; low bit = initiator (0 client, 1 server); next bit = bidirectional or unidirectional [@rfc9000].
- Client's first Destination Connection ID: at least 8 bytes, unpredictable [@rfc9000].
- Initial window (recommended): 10 x max_datagram_size, limited to the larger of 14,720 bytes or 2 x max_datagram_size; minimum window recommended 2 x max_datagram_size [@rfc9002].
- Packet-loss thresholds (recommended values): packet threshold 3, time threshold 9/8 RTT [@rfc9002].
- NAT UDP state can expire after as little as about 30 s idle (RFC 9308 cites a 2010 study) [@rfc9308].
- ALPN must be used unless another mechanism agrees the protocol; if none is negotiated the endpoint must close with no_application_protocol (error 0x0178) [@rfc9001].

## Common misconceptions

- "QUIC is faster on every path": it removes TCP head-of-line blocking and a handshake round trip; on clean low-latency links gains are small (reasoned, not a measured claim).
- "0-RTT is free": replayable; the most effective defence is disabling it [@rfc9001].
- "Connection IDs make you invisible": linkability remains via timing [@rfc9308].

## Practical implications

- Some networks block all UDP, so be ready to fall back to another transport (for HTTP, TLS over TCP) [@rfc9308]. Allowing UDP/443 is the (inference) enabling step.
- Load balancers that route on the 4-tuple may break connections on NAT rebinding; one method is to encode routing information in the connection ID [@rfc9308].
- Plan for reduced packet-level visibility; rely on endpoint logs and qlog-style telemetry (derived).

## Terminology

- Connection ID (CID): identifier chosen by each endpoint for routing and migration.
- CRYPTO frame: carries TLS handshake bytes.
- 0-RTT: application data sent with the first flight, replayable.
- Path validation: proof a peer can receive at a new address.
