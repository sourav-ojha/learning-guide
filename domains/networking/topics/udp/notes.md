---
domain: networking
topic: udp
type: notes
title: UDP
updated: 2026-11-30
word_budget: 900
references:
  - id: rfc768
    title: "RFC 768: User Datagram Protocol"
    url: https://www.rfc-editor.org/rfc/rfc768
    org: IETF
    author: J. Postel
    published: 1980-08
    accessed: 2026-11-30
    section: "Format; Fields; Protocol Application"
    kind: spec
    anchors:
      - quote: "the minimum value of the length is eight"
        supports: "UDP length field minimum is 8"
      - quote: "Length is the length in octets of this user datagram including this header and the data"
        supports: "The UDP header is source port, destination port, length and checksum; length counts header plus data, minimum 8 bytes"
      - quote: "An all zero transmitted checksum value means that the transmitter generated no checksum"
        supports: "IPv4 checksum may be zero, meaning not computed"
  - id: rfc1122
    title: "RFC 1122: Requirements for Internet Hosts -- Communication Layers"
    url: https://www.rfc-editor.org/rfc/rfc1122
    org: IETF
    author: R. Braden (Ed.)
    published: 1989-10
    accessed: 2026-11-30
    section: "4.1.1 Introduction; 4.1.3.1 Ports; 4.1.3.4 UDP Checksums; 4.1.3.5 UDP Multihoming"
    kind: spec
    anchors:
      - quote: "the only services it provides over IP are checksumming of data and multiplexing by port number"
        supports: "UDP adds only ports and a checksum; retransmission etc. is the application job"
      - quote: "UDP SHOULD send an ICMP Port Unreachable message"
        supports: "No listener: host should send ICMP Port Unreachable"
      - quote: "should use a source address for the response that is the same as the specific destination address of the request"
        supports: "A request/response application should reply from the address the request was sent to: the response source address is the request's specific destination address (should, not must)"
  - id: rfc8085
    title: "RFC 8085: UDP Usage Guidelines"
    url: https://www.rfc-editor.org/rfc/rfc8085
    org: IETF
    author: L. Eggert, G. Fairhurst, G. Shepherd
    published: 2017-03
    accessed: 2026-11-30
    section: "3.1.3 Low Data-Volume Applications; 3.2 Message Size Guidelines; 3.3 Reliability Guidelines; 3.5 Middlebox Traversal Guidelines; 5 Programming Guidelines; 5.2 ICMP Guidelines; 6 Security Considerations"
    kind: spec
    anchors:
      - quote: "SHOULD NOT send more than one UDP datagram every 3 seconds"
        supports: "At most one datagram per 3 s with no RTT estimate"
      - quote: "UDP applications SHOULD similarly use an initial latency estimate of 1 second"
        supports: "Initial timeout 1 s with no RTT estimate"
      - quote: "For IPv4, EMTU_S is the smaller of 576 bytes and the first-hop MTU"
        supports: "Safe size when the path is unknown: 576-byte packets on IPv4 (the 548-byte payload subtracts the 20-byte IP and 8-byte UDP headers)"
      - quote: "For IPv6, EMTU_S is 1280 bytes"
        supports: "Safe size when the path is unknown: 1280-byte packets on IPv6 (the 1,232-byte payload subtracts the 40-byte IPv6 and 8-byte UDP headers)"
      - quote: "SHOULD NOT transmit them more frequently than once every 15 seconds"
        supports: "Keepalives through middleboxes: no more often than every 15 s"
  - id: rfc791
    title: "RFC 791: Internet Protocol"
    url: https://www.rfc-editor.org/rfc/rfc791
    org: IETF
    published: 1981-09
    accessed: 2026-11-30
    section: "3.1 Internet Header Format; 3.2 Discussion (Fragmentation and Reassembly)"
    kind: spec
    anchors:
      - quote: "the fragment offset field tells the receiver the position of a fragment in the original datagram"
        supports: "IP fragmentation and reassembly use the fragment offset"
      - quote: "note that the minimum value for a correct header is 5"
        supports: "Minimum IPv4 header is 5 words (20 bytes); with the 8-byte UDP header, one packet on a 1500-byte MTU carries 1,472 bytes of payload over IPv4"
      - quote: "This field allows the length of a datagram to be up to 65,535 octets"
        supports: "A 64 KB datagram is the IP maximum (65,535 octets)"
  - id: rfc8200
    title: "RFC 8200: Internet Protocol, Version 6 (IPv6) Specification"
    url: https://www.rfc-editor.org/rfc/rfc8200
    org: IETF
    author: S. Deering, R. Hinden
    published: 2017-07
    accessed: 2026-11-30
    section: "4.5 Fragment Header; 5 Packet Size Issues; 8.1 Upper-Layer Checksums"
    kind: spec
    anchors:
      - quote: "within 60 seconds of the reception of the first"
        supports: "IPv6 reassembly gives up after 60 s"
      - quote: "IPv6 receivers must discard UDP packets containing a zero checksum and should log the error"
        supports: "IPv6 requires the checksum and receivers discard a zero checksum"
      - quote: "the minimum-length IPv6 header (i.e., an IPv6 header with no extension headers) is 20 octets longer than a minimum-length IPv4 header"
        supports: "The IPv6 header is 40 bytes (20 more than IPv4's 20), so a 1500-byte MTU leaves 1,452 bytes of UDP payload over IPv6"
  - id: rfc8900
    title: "RFC 8900: IP Fragmentation Considered Fragile"
    url: https://www.rfc-editor.org/rfc/rfc8900
    org: IETF
    author: R. Bonica, F. Baker, G. Huston, R. Hinden, O. Troan, F. Gont
    published: 2020-09
    accessed: 2026-11-30
    section: "3.4 Stateless Firewalls; 3.5 Equal-Cost Multipath, Link Aggregate Groups, and Stateless Load Balancers"
    kind: spec
    anchors:
      - quote: "because port information is only available in the first fragment and not available in the subsequent fragments"
        supports: "Only the first fragment carries ports"
      - quote: "Accept all subsequent fragments, possibly admitting certain classes of attack"
        supports: "A stateless firewall that filters on ports can accept all later fragments, admitting some attacks"
      - quote: "Block all subsequent fragments, possibly blocking legitimate traffic"
        supports: "Or it can block all later fragments, dropping legitimate traffic"
      - quote: "the NAT device must virtually reassemble fragmented packets in order to translate and forward each fragment"
        supports: "NATs must virtually reassemble fragments to translate each one"
      - quote: "It is difficult to determine why network operators drop fragments."
        supports: "Some operators drop fragments"
      - quote: "fragmented packets belonging to the same flow can be divided between that link and another"
        supports: "ECMP hashing can split fragments of one flow across links"
      - quote: "it can be exploited by resource exhaustion attacks"
        supports: "Reassembly state is an attack surface"
      - quote: "Developers SHOULD NOT develop new protocols or applications that rely on IP fragmentation"
        supports: "New protocols should not rely on IP fragmentation"
      - quote: "with one fragment missing from each packet so that the reassembly is impossible"
        supports: "Any one missing fragment makes reassembly of the datagram impossible, so one lost fragment sinks it"
  - id: rfc4787
    title: "RFC 4787: Network Address Translation (NAT) Behavioral Requirements for Unicast UDP"
    url: https://www.rfc-editor.org/rfc/rfc4787
    org: IETF
    author: F. Audet (Ed.), C. Jennings
    published: 2007-01
    accessed: 2026-11-30
    section: "4.3 Mapping Refresh (REQ-5, REQ-6)"
    kind: spec
    anchors:
      - quote: "A default value of five minutes or more for the NAT UDP mapping timer is RECOMMENDED"
        supports: "NAT UDP mapping default of 5 minutes or more recommended"
  - id: rfc9000
    title: "RFC 9000: QUIC: A UDP-Based Multiplexed and Secure Transport"
    url: https://www.rfc-editor.org/rfc/rfc9000
    org: IETF
    author: J. Iyengar (Ed.), M. Thomson (Ed.)
    published: 2021-05
    accessed: 2026-11-30
    section: "14 Datagram Size"
    kind: spec
    anchors:
      - quote: "have UDP payloads of at least 1200 bytes"
        supports: "QUIC needs 1,200-byte datagrams"
      - quote: "UDP datagrams MUST NOT be fragmented at the IP layer."
        supports: "QUIC forbids IP-layer fragmentation of its UDP datagrams"
      - quote: "QUIC MUST NOT be used if the network path cannot support a maximum datagram size of at least 1200 bytes"
        supports: "QUIC must not run on a path that cannot carry 1,200-byte datagrams"
  - id: linux-udp7
    title: "udp(7) - Linux manual page"
    url: https://man7.org/linux/man-pages/man7/udp.7.html
    org: Linux man-pages project
    accessed: 2026-11-30
    section: "DESCRIPTION; Error handling; ERRORS"
    kind: official-docs
  - id: linux-socket7
    title: "socket(7) - Linux manual page"
    url: https://man7.org/linux/man-pages/man7/socket.7.html
    org: Linux man-pages project
    accessed: 2026-11-30
    section: "SO_RCVBUF; SO_RXQ_OVFL"
    kind: official-docs
    anchors:
      - quote: "The kernel doubles this value (to allow space for bookkeeping overhead)"
        supports: "Linux doubles SO_RCVBUF"
  - id: linux-ip-sysctl
    title: "IP Sysctl - The Linux Kernel documentation"
    url: https://docs.kernel.org/networking/ip-sysctl.html
    org: The Linux kernel
    accessed: 2026-11-30
    section: "ip_local_port_range"
    kind: official-docs
    anchors:
      - quote: "The default values are 32768 and 60999 respectively"
        supports: "Linux ephemeral ports 32768-60999"
  - id: ss8
    title: "ss(8) - Linux manual page"
    url: https://man7.org/linux/man-pages/man8/ss.8.html
    org: iproute2
    accessed: 2026-11-30
    section: "OPTIONS (-u, -m)"
    kind: official-docs
  - id: node-dgram
    title: "Node.js v22 documentation: UDP/datagram sockets"
    url: https://nodejs.org/docs/latest-v22.x/api/dgram.html
    org: OpenJS Foundation
    accessed: 2026-11-30
    section: "socket.connect(); socket.send(); Note about UDP datagram size"
    kind: official-docs
    anchors:
      - quote: "65,507 bytes = 65,535 - 8 bytes UDP header - 20 bytes IP header"
        supports: "Largest IPv4 UDP payload is 65,507 bytes"
      - quote: "the only way to know for sure that the datagram has been sent is by using a callback"
        supports: "Send completion is reported only via the callback"
  - id: aws-nlb
    title: "Elastic Load Balancing: Network Load Balancers"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/network/network-load-balancers.html
    org: AWS
    accessed: 2026-11-30
    section: "Connection idle timeout"
    kind: official-docs
    anchors:
      - quote: "sets the idle timeout value for UDP flows to 120 seconds"
        supports: "NLB UDP idle timeout 120 s fixed"
  - id: aws-sg-conntrack
    title: "Amazon EC2 security group connection tracking"
    url: https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/security-group-connection-tracking.html
    org: AWS
    accessed: 2026-11-30
    section: "Idle connection tracking timeout"
    kind: official-docs
    anchors:
      - quote: "for idle UDP flows classified as streams which have seen more than one request-response transaction. Min: 60 seconds Max: 180 seconds Default: 180 seconds"
        supports: "Security group UDP stream timeout, default 180 s"
      - quote: "for idle UDP flows that have seen traffic only in a single direction or a single request-response transaction. Min: 30 seconds Max: 60 seconds Default: 30 seconds"
        supports: "Security group UDP timeout (one direction or one exchange), default 30 s"
---

## Core ideas

- UDP adds two things to IP: ports and a checksum. Retransmission, ordering, flow control and congestion control are the application's job [@rfc1122].
- It carries messages, not a stream: one send is one datagram is one receive [@linux-udp7].
- Delivery and duplicate protection are not guaranteed [@rfc768]. A successful send says nothing about arrival.
- The only feedback is ICMP, and it is asynchronous, filtered and optional to rely on [@rfc8085].
- A datagram should fit in one IP packet. Fragments cause problems for stateless firewalls, NATs and ECMP load balancers, and some operators drop them [@rfc8900].
- There is no connection, but NATs, firewalls and load balancers keep per-flow state and expire it on idle [@rfc8085].

## Key mechanisms

| Mechanism | How it works |
|---|---|
| Header | Source port, destination port, length, checksum; 8 bytes [@rfc768] [@rfc8085] |
| Checksum | Covers a pseudo-header (IP addresses, protocol, UDP length), header and payload. Bad checksum: silently discarded [@rfc768] [@rfc1122] |
| No listener | Host should return ICMP Port Unreachable; Linux reports it as `ECONNREFUSED` on a later call [@rfc1122] [@linux-udp7] |
| `connect()` | Local only: sets the default destination and filters other senders. No packet is sent [@rfc8085] [@linux-udp7] |
| Fragmentation | IP splits a datagram larger than the MTU; only the first fragment has ports; one lost fragment loses all [@rfc791] [@rfc8900] |
| Receive buffer | Datagrams queue per socket; overflow is dropped and counted (`SO_RXQ_OVFL`, `d` in `ss -uam`) [@linux-socket7] [@ss8] |
| Middlebox state | Created by the first datagram of a flow, refreshed by traffic, deleted after an idle timeout [@rfc8085] [@rfc4787] |
| Reply address | A request/response server should reply from the address the request was sent to [@rfc1122] |

## Facts worth remembering

- IP protocol number 17. Minimum length field value 8 [@rfc768].
- Largest IPv4 payload: 65,507 bytes (65,535 − 20 − 8) [@node-dgram].
- One packet on a 1500-byte MTU: 1,472 bytes of payload over IPv4, 1,452 over IPv6 [@rfc791] [@rfc8200].
- Safe sizes when the path is unknown: 576-byte packets on IPv4 (548 payload), 1280 on IPv6 (1,232 payload) [@rfc8085].
- QUIC requires paths that carry 1,200-byte datagrams and forbids IP fragmentation [@rfc9000].
- IPv4 checksum may be zero (not computed); IPv6 requires it and receivers discard zero [@rfc768] [@rfc8200].
- IPv6 reassembly gives up 60 s after the first fragment arrives [@rfc8200].
- NAT UDP mapping: at least 2 minutes required, 5 minutes or more recommended as default; many devices use less [@rfc4787] [@rfc8085].
- AWS security group UDP tracking defaults: 30 s (one direction or one exchange), 180 s (stream); both configurable [@aws-sg-conntrack].
- AWS NLB UDP flow idle timeout: 120 s, fixed [@aws-nlb].
- Keepalives through middleboxes: no more often than every 15 s [@rfc8085].
- No RTT estimate: initial timeout 1 s, at most one datagram per 3 s to a destination [@rfc8085].
- Linux ephemeral ports: 32768 to 60999 [@linux-ip-sysctl].
- Linux doubles the `SO_RCVBUF` value you set; the cap is `net.core.rmem_max` [@linux-socket7].

## Common misconceptions

- **"UDP is faster than TCP."** It skips the handshake and never waits for a retransmission. It does not make packets travel faster, and a reliable protocol on top pays for reliability again.
- **"No error means it was delivered."** The send callback reports DNS and send errors, not arrival; loss is silent (inference) [@node-dgram].
- **"`connect()` checks that the server is there."** It sends nothing [@rfc8085].
- **"A 64 KB datagram is fine because the API accepts it."** It becomes dozens of fragments, any one of which can sink it [@rfc791] [@rfc8900].
- **"UDP is stateless, so idle timeouts do not apply."** The endpoints are stateless; the NAT, security group and load balancer in between are not [@rfc8085].
- **"The source address tells me who sent it."** It is trivially forged; this is what reflection attacks use [@rfc8085].
- **"DNS is UDP only."** DNS needs TCP as well; see [DNS](topic:dns).

## Practical implications

- Put a timeout and a bounded, backed-off retry on every UDP request; make handlers tolerate duplicates.
- Keep payloads at or under 1,232 bytes unless you control the whole path; never depend on fragmentation.
- Allow UDP explicitly in security groups and ACLs; a TCP rule for the same port does not cover it.
- For flows that must accept server-initiated datagrams, send a keepalive shorter than the shortest idle timeout on the path.
- Size the receive buffer for bursts and watch the socket drop counter; UDP has no backpressure.
- Do not answer unauthenticated small requests with large responses.
- When debugging, capture on both ends. Absence of ICMP proves nothing.

## Terminology

| Term | Meaning |
|---|---|
| Datagram | One self-contained UDP message; see also [IP datagram](glossary:ip-datagram) |
| [Pseudo-header](glossary:pseudo-header) | IP fields included in the checksum but not transmitted in the UDP header |
| [Ephemeral port](glossary:ephemeral-port) | Local port the kernel assigns to a socket that did not bind one |
| [IP fragmentation](glossary:ip-fragmentation) | Splitting a datagram larger than the MTU into several packets |
| [Connected UDP socket](glossary:connected-udp-socket) | Socket with a fixed default peer; no connection exists on the wire |
| [Reflection and amplification](glossary:reflection-amplification) | Forged-source requests that make a server send large responses to a victim |
| [EDNS(0)](glossary:edns0) | DNS mechanism for advertising a UDP payload size above 512 bytes |
