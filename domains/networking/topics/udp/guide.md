---
domain: networking
topic: udp
type: guide
title: UDP
updated: 2026-12-05
word_budget: 3200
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
        supports: "UDP length field minimum is 8 (empty datagram)"
  - id: rfc1122
    title: "RFC 1122: Requirements for Internet Hosts -- Communication Layers"
    url: https://www.rfc-editor.org/rfc/rfc1122
    org: IETF
    author: R. Braden (Ed.)
    published: 1989-10
    accessed: 2026-11-30
    section: "4.1.1 Introduction; 4.1.3.1 Ports; 4.1.3.3 ICMP Messages; 4.1.3.4 UDP Checksums; 4.1.3.5 UDP Multihoming"
    kind: spec
    anchors:
      - quote: "it MUST default to checksumming on"
        supports: "Hosts must default to generating UDP checksums"
      - quote: "UDP SHOULD send an ICMP Port Unreachable message"
        supports: "Host should answer a datagram for a port with no socket with ICMP Port Unreachable"
      - quote: "the source address for the response SHOULD be the specific-destination address of the request"
        supports: "A server with several addresses should reply from the address the request was sent to; the reply's source address should match the request's destination"
  - id: rfc8085
    title: "RFC 8085: UDP Usage Guidelines"
    url: https://www.rfc-editor.org/rfc/rfc8085
    org: IETF
    author: L. Eggert, G. Fairhurst, G. Shepherd
    published: 2017-03
    accessed: 2026-11-30
    section: "3 Introduction; 3.1.3 Low Data-Volume Applications; 3.2 Message Size Guidelines; 3.3 Reliability Guidelines; 3.4 Checksum Guidelines; 3.5 Middlebox Traversal Guidelines; 5 Programming Guidelines; 5.2 ICMP Guidelines; 6 Security Considerations"
    kind: spec
    anchors:
      - quote: "SHOULD NOT transmit them more frequently than once every 15 seconds"
        supports: "Keepalives no more often than every 15 seconds"
      - quote: "SHOULD NOT send more than one UDP datagram every 3 seconds"
        supports: "Low-volume senders with no RTT estimate send at most one datagram per 3 s"
      - quote: "SHOULD be robust to delivery delays up to 2 minutes"
        supports: "An application should be prepared for datagrams that are lost, duplicated, reordered, or delayed by as much as two minutes"
      - quote: "SHOULD handle datagram loss, duplication, reordering"
        supports: "An application should handle datagram loss, duplication and reordering"
      - quote: "A UDP application therefore SHOULD NOT rely on their delivery for correct and safe operation"
        supports: "ICMP is increasingly filtered by middleboxes, so an application should not rely on receiving it"
      - quote: "Any application response to ICMP error messages SHOULD be robust to temporary routing failures"
        supports: "Applications should not abort a session on one unreachable message because ICMP is spoofable and possibly transient"
      - quote: "SHOULD validate payload in ICMP messages"
        supports: "Applications should validate ICMP messages because they are spoofable"
      - quote: "a significant fraction of currently deployed middleboxes unfortunately use shorter timeouts"
        supports: "NAT (deployed): many use less than the required 2 minutes"
      - quote: "Applications that respond to short requests with potentially large responses are a potential vector for amplification attacks"
        supports: "Sudden inbound flood of large UDP responses you never asked for: reflection attack using your address as the forged source"
  - id: rfc791
    title: "RFC 791: Internet Protocol"
    url: https://www.rfc-editor.org/rfc/rfc791
    org: IETF
    published: 1981-09
    accessed: 2026-11-30
    section: "2.3 Function Description (Fragmentation); 3.1 Internet Header Format; 3.2 Discussion (Fragmentation and Reassembly)"
    kind: spec
    anchors:
      - quote: "All hosts must be prepared to accept datagrams of up to 576 octets"
        supports: "Every IPv4 host must accept a 576-byte datagram; 548 bytes on an IPv4 path you know nothing about is 576 minus 20-byte IP and 8-byte UDP headers, staying within one fragment avoids fragmentation"
      - quote: "Total Length: 16 bits Total Length is the length of the datagram, measured in octets, including internet header"
        supports: "Protocol maximum for IPv4 is 65,507 bytes: 16-bit IP total length of 65,535 minus the IP header and UDP header"
      - quote: "Note that the minimum value for a correct header is 5"
        supports: "IPv4 header is 20 bytes minimum (IHL of 5 words), so a 1500-byte MTU path carries 1,472 bytes of UDP payload"
  - id: rfc8200
    title: "RFC 8200: Internet Protocol, Version 6 (IPv6) Specification"
    url: https://www.rfc-editor.org/rfc/rfc8200
    org: IETF
    author: S. Deering, R. Hinden
    published: 2017-07
    accessed: 2026-11-30
    section: "4.5 Fragment Header; 5 Packet Size Issues; 8.1 Upper-Layer Checksums; 8.3 Maximum Upper-Layer Payload Size"
    kind: spec
    anchors:
      - quote: "IPv6 receivers must discard UDP packets containing a zero checksum"
        supports: "IPv6 UDP checksum mandatory; zero checksum discarded"
      - quote: "within 60 seconds of the reception of the first"
        supports: "IPv6 reassembly timer is 60 seconds"
      - quote: "IPv6 requires that every link in the Internet have an MTU of 1280 octets or greater"
        supports: "Stay within 1,232 bytes (1280-octet IPv6 minimum link MTU minus 40-byte IP and 8-byte UDP headers) to avoid fragmentation"
  - id: rfc8900
    title: "RFC 8900: IP Fragmentation Considered Fragile"
    url: https://www.rfc-editor.org/rfc/rfc8900
    org: IETF
    author: R. Bonica, F. Baker, G. Huston, R. Hinden, O. Troan, F. Gont
    published: 2020-09
    accessed: 2026-11-30
    section: "3.2 Policy-Based Routing; 3.4 Stateless Firewalls; 3.5 Equal-Cost Multipath, Link Aggregate Groups, and Stateless Load Balancers; 3.7 Security Vulnerabilities; 6.1 For Application and Protocol Developers"
    kind: spec
    anchors:
      - quote: "because port information is only available in the first fragment and not available in the subsequent fragments"
        supports: "Only the first fragment carries ports; stateless firewalls must accept or block all later fragments"
      - quote: "fragmented packets belonging to the same flow can be divided between that link and another"
        supports: "ECMP hashing can split fragments of one flow across links"
      - quote: "it can be exploited by resource exhaustion attacks"
        supports: "Reassembly state is an attack surface"
      - quote: "Developers SHOULD NOT develop new protocols or applications that rely on IP fragmentation"
        supports: "New protocols should not rely on IP fragmentation"
      - quote: "IP fragmentation causes problems for Equal-Cost Multipath (ECMP), Link Aggregate Groups (LAG), and other stateless load- distribution technologies"
        supports: "A load balancer or ECMP router that hashes on the 5-tuple may send fragments of one datagram down different paths"
      - quote: "If the packet or packet fragment does not contain a transport- layer header, the algorithm accepts only the following 3-tuple as input"
        supports: "A load balancer or ECMP router that hashes on the 5-tuple falls back to addresses only for fragments without a transport header"
      - quote: "IP fragmentation causes problems for stateless firewalls whose rules include TCP and UDP ports"
        supports: "Small messages work but large ones never arrive: datagram exceeds the path MTU and fragments are dropped by a firewall, NAT or load balancer"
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
      - quote: "A NAT UDP mapping timer MUST NOT expire in less than two minutes"
        supports: "NAT UDP mapping timer minimum is 2 minutes"
      - quote: "A default value of five minutes or more for the NAT UDP mapping timer is RECOMMENDED"
        supports: "NAT UDP mapping timer default of 5 minutes or more is recommended"
      - quote: "The NAT mapping Refresh Direction MUST have a \"NAT Outbound refresh behavior\" of \"True\""
        supports: "Outbound packets must refresh the NAT UDP mapping"
      - quote: "The NAT mapping Refresh Direction MAY have a \"NAT Inbound refresh behavior\" of \"True\""
        supports: "Inbound refresh of the NAT UDP mapping is optional"
  - id: rfc9000
    title: "RFC 9000: QUIC: A UDP-Based Multiplexed and Secure Transport"
    url: https://www.rfc-editor.org/rfc/rfc9000
    org: IETF
    author: J. Iyengar (Ed.), M. Thomson (Ed.)
    published: 2021-05
    accessed: 2026-11-30
    section: "1 Overview; 14 Datagram Size"
    kind: spec
    anchors:
      - quote: "have UDP payloads of at least 1200 bytes"
        supports: "QUIC Initial datagrams need UDP payloads of at least 1,200 bytes"
      - quote: "UDP datagrams MUST NOT be fragmented at the IP layer"
        supports: "QUIC forbids IP fragmentation of its datagrams"
      - quote: "QUIC MUST NOT be used if the network path cannot support a maximum datagram size of at least 1200 bytes"
        supports: "QUIC must not run on a path that cannot carry 1,200-byte datagrams"
  - id: linux-udp7
    title: "udp(7) - Linux manual page"
    url: https://man7.org/linux/man-pages/man7/udp.7.html
    org: Linux man-pages project
    accessed: 2026-11-30
    section: "DESCRIPTION; Address format; Error handling; /proc interfaces; Socket options; ERRORS"
    kind: official-docs
    anchors:
      - quote: "when it is bigger, the packet is truncated and the MSG_TRUNC flag is set"
        supports: "Datagram larger than the buffer is truncated and MSG_TRUNC set"
      - quote: "When connect(2) is called on the socket, the default destination address is set and datagrams can now be sent using send(2) or write(2)"
        supports: "connect() on a UDP socket records a default destination so send() needs no address"
  - id: linux-socket7
    title: "socket(7) - Linux manual page"
    url: https://man7.org/linux/man-pages/man7/socket.7.html
    org: Linux man-pages project
    accessed: 2026-11-30
    section: "SO_RCVBUF; SO_RXQ_OVFL; /proc interfaces (rmem_default, rmem_max)"
    kind: official-docs
    anchors:
      - quote: "The kernel doubles this value (to allow space for bookkeeping overhead)"
        supports: "Kernel doubles the SO_RCVBUF value set"
  - id: linux-ip-sysctl
    title: "IP Sysctl - The Linux Kernel documentation"
    url: https://docs.kernel.org/networking/ip-sysctl.html
    org: The Linux kernel
    accessed: 2026-11-30
    section: "ip_local_port_range; icmp_ratelimit; icmp_ratemask; UDP variables"
    kind: official-docs
    anchors:
      - quote: "The default values are 32768 and 60999 respectively"
        supports: "Linux ephemeral port range defaults to 32768-60999"
      - quote: "Mask made of ICMP types for which rates are being limited"
        supports: "Linux rate-limits the Destination Unreachable messages it sends by default (default ratemask 6168 includes type 3)"
  - id: ss8
    title: "ss(8) - Linux manual page"
    url: https://man7.org/linux/man-pages/man8/ss.8.html
    org: iproute2
    accessed: 2026-11-30
    section: "OPTIONS (-u, -a, -n, -p, -m)"
    kind: official-docs
  - id: tcpdump1
    title: "tcpdump(1) man page"
    url: https://www.tcpdump.org/manpages/tcpdump.1.html
    org: The Tcpdump Group
    accessed: 2026-11-30
    section: "OPTIONS (-n, -v); OUTPUT FORMAT (UDP Packets, IP Fragmentation)"
    kind: official-docs
    anchors:
      - quote: "don't convert addresses (i.e., host addresses, port numbers, etc.) to names"
        supports: "-n disables address and port name lookups"
      - quote: "fragmentation information will be printed only with the -v flag"
        supports: "Fragment details print only with -v"
      - quote: "fragments after the first contain no higher level protocol header"
        supports: "Later fragments have no transport header"
  - id: pcap-filter7
    title: "pcap-filter(7) man page"
    url: https://www.tcpdump.org/manpages/pcap-filter.7.html
    org: The Tcpdump Group
    accessed: 2026-11-30
    section: "port; ICMP type field values; EXAMPLES"
    kind: official-docs
  - id: node-dgram
    title: "Node.js v22 documentation: UDP/datagram sockets"
    url: https://nodejs.org/docs/latest-v22.x/api/dgram.html
    org: OpenJS Foundation
    accessed: 2026-11-30
    section: "socket.connect(); socket.send(); Note about UDP datagram size; dgram.createSocket() options"
    kind: official-docs
    anchors:
      - quote: "Sending a datagram greater than the receiver MTU will not work because the packet will get silently dropped without informing the source"
        supports: "Datagram larger than the receiver MTU will not work; it is silently dropped without informing the source"
      - quote: "The only way to know for sure that the datagram has been sent is by using a callback"
        supports: "The callback reports that the datagram was handed to the OS (or a DNS or local error), never that it arrived"
      - quote: "If an error occurs and a callback is given, the error will be passed as the first argument to the callback"
        supports: "A send callback error means the local send failed; the callback never reports remote delivery"
  - id: aws-nlb
    title: "Elastic Load Balancing: Network Load Balancers"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/network/network-load-balancers.html
    org: AWS
    accessed: 2026-11-30
    section: "Connection idle timeout"
    kind: official-docs
    anchors:
      - quote: "sets the idle timeout value for UDP flows to 120 seconds"
        supports: "NLB UDP idle timeout is 120 s, not configurable"
      - quote: "Elastic Load Balancing sets the idle timeout value for UDP flows to 120 seconds"
        supports: "Session state lost mid-stream behind an NLB after a pause: flow idled past 120 s and was re-hashed to another target"
  - id: aws-sg-conntrack
    title: "Amazon EC2 security group connection tracking"
    url: https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/security-group-connection-tracking.html
    org: AWS
    accessed: 2026-11-30
    section: "Untracked connections; Idle connection tracking timeout"
    kind: official-docs
    anchors:
      - quote: "idle UDP flows that have seen traffic only in a single direction or a single request-response transaction. Min: 30 seconds Max: 60 seconds Default: 30 seconds"
        supports: "Security group UDP timeout 30 s for one-direction or single request-response flows"
      - quote: "idle UDP flows classified as streams which have seen more than one request-response transaction. Min: 60 seconds Max: 180 seconds Default: 180 seconds"
        supports: "Security group UDP stream timeout 180 s"
---

## Why it matters

UDP is IP plus two things: port numbers and a checksum [@rfc1122]. There is no handshake, no acknowledgement, no retransmission, no ordering and no flow or congestion control; an application that needs any of those builds it itself [@rfc1122]. That makes UDP the base layer for protocols that want their own rules: [DNS](topic:dns) sends one question and one answer without paying for a connection, and [QUIC](topic:quic) carries its packets in UDP datagrams and implements reliability above them [@rfc9000].

For a working engineer UDP mostly explains absences. A StatsD or syslog sender that never reports an error while every metric is being dropped. A DNS answer that works at 400 bytes and vanishes at 1,600. A VPN or game session that dies after 30 quiet seconds. HTTP/3 that works at home and is never used in the office. In each case nothing in UDP is broken; something that TCP would have done was never anyone's job.

## The 80/20

- UDP is IP plus port numbers and a checksum: no handshake, acknowledgement, retransmission, ordering or flow or congestion control, so the application builds what it needs [@rfc1122].
- One send is one datagram and one receive returns one datagram; delivery and duplicate protection are not guaranteed [@rfc768] [@linux-udp7].
- Silence means nothing: the only feedback is ICMP Port Unreachable, which RFC 8085 says not to rely on [@rfc8085].
- Stay within 1,232 bytes (548 on an IPv4 path you know nothing about) to avoid fragmentation, where one lost fragment loses the whole datagram [@rfc791] [@rfc8200] [@rfc8085].
- Middleboxes invent connections and delete them after idle time (for example 120 s on an AWS NLB), so inbound traffic is dropped once state is gone [@rfc8085] [@aws-nlb].
- When the application reads too slowly, the kernel drops what does not fit in the receive buffer [@linux-socket7].

Defer: multicast and broadcast, UDP-Lite, DTLS, and the Linux segmentation offloads.

## How it works

### The header

```
 0               16              31
+---------------+---------------+
|  Source port  |   Dest port   |
+---------------+---------------+
|    Length     |   Checksum    |
+---------------+---------------+
|  payload (Length - 8 bytes)   |
+-------------------------------+
```

Four fields, eight bytes [@rfc768] [@rfc8085]:

| Field | Meaning |
|---|---|
| Source port | Where replies should go. Optional: zero when no reply is expected [@rfc768] |
| Destination port | Selects the receiving socket |
| Length | Header plus payload in bytes; the minimum is 8, an empty datagram [@rfc768] |
| Checksum | Covers a pseudo-header (source and destination IP address, protocol, UDP length), the UDP header and the payload [@rfc768] |

UDP is IP protocol number 17 [@rfc768]. Unlike [TCP](topic:tcp) there is no sequence number, flag or window: nothing in the header ties one datagram to the next, so "a UDP connection" exists only in the heads of the endpoints and of the middleboxes between them.

### What the checksum does and does not protect

Including IP addresses in the checksum catches datagrams delivered to the wrong host. A receiver silently discards a datagram whose checksum is wrong; no error goes to either application [@rfc1122]. Over IPv4 the sender may transmit zero in the field to mean "no checksum computed" [@rfc768], though hosts must default to generating one [@rfc1122]. Over IPv6 the checksum is mandatory and a receiver must discard a datagram that arrives with zero, with an exception for tunnel protocols on specifically enabled ports [@rfc8200].

It is a 16-bit sum, not a cryptographic check, and it authenticates nothing. RFC 8085 recommends that applications add their own integrity check where it matters, and DTLS or IPsec where security matters [@rfc8085].

### Messages, not a stream

One send produces one datagram and one receive returns one datagram: on Linux all receive operations return only one packet, and if the buffer is smaller than the datagram the excess is cut off and `MSG_TRUNC` is set [@linux-udp7]. This is the opposite of TCP's byte stream. Boundaries are preserved, so there is no framing problem, but a message must fit in a datagram.

Delivery and duplicate protection are not guaranteed [@rfc768]. An application should be prepared for datagrams that are lost, duplicated, reordered, or delayed by as much as two minutes [@rfc8085].
### How big a datagram can be

Three different limits apply, and only the smallest one is safe.

| Limit | UDP payload | Source of the limit |
|---|---|---|
| Protocol maximum, IPv4 | 65,507 bytes | 16-bit IP total length of 65,535, minus a 20-byte IP header and 8-byte UDP header [@rfc791] [@node-dgram] |
| One packet on a 1500-byte MTU path | 1,472 (IPv4), 1,452 (IPv6) | MTU minus the IP header (20 bytes minimum for IPv4, 40 for IPv6) and UDP header [@rfc791] [@rfc8200] [@rfc8085] |
| Safe when the path is unknown | 548 (IPv4), 1,232 (IPv6) | Every IPv4 host must accept a 576-byte datagram; every IPv6 link has an MTU of at least 1280 [@rfc791] [@rfc8200] [@rfc8085] |

A datagram larger than the path MTU is fragmented by IP: split into several packets that the destination host reassembles [@rfc791]. In IPv4 any router on the path may fragment unless the Don't Fragment bit is set; in IPv6 only the sender may [@rfc791] [@rfc8200]. UDP itself is unaware of this, and fragmentation is where large UDP messages go wrong:

- **Only the first fragment has the UDP header.** Later fragments carry no ports. A stateless firewall must either pass all of them blindly or drop them; a load balancer or ECMP router that hashes on the 5-tuple falls back to addresses only, and may send fragments of one datagram down different paths [@rfc8900].
- **Loss is all-or-nothing.** The receiver holds fragments until the set is complete or a reassembly timer expires, then discards them all [@rfc791]. IPv6 fixes that timer at 60 seconds [@rfc8200]. One lost fragment loses the datagram.
- **Reassembly state is an attack surface**, so devices limit or refuse it [@rfc8900].

The guidance in RFC 8085 is therefore: do not send datagrams that exceed the path MTU, and when you cannot discover it, stay within the conservative sizes above [@rfc8085]. Protocol designers follow it. QUIC forbids IP fragmentation of its datagrams and refuses to run on a path that cannot carry 1,200 bytes [@rfc9000]; DNS advertises a maximum UDP size and falls back to TCP ([DNS transport](topic:dns)). Path MTU discovery itself belongs to [ICMP, MTU and fragmentation](topic:icmp-mtu).

### Sockets: bound, unbound, "connected"

A UDP socket receives on a local address and port. If the application sends without binding, the kernel picks a free port from the ephemeral range and binds to all addresses [@linux-udp7]; on Linux that range defaults to 32768 to 60999 [@linux-ip-sysctl].

`connect()` on a UDP socket sends nothing. It is a local operation that records a default destination, so that `send()` needs no address, and filters incoming traffic to that peer [@rfc8085] [@linux-udp7]. Node's `socket.connect()` does the same: every later `send()` goes to that peer, and messages from anyone else are not delivered [@node-dgram].

A server with several addresses should reply from the address the request was sent to [@rfc1122]. A client, a NAT and a firewall all match the reply against the request's addresses and ports; a reply from a different source address is a new, unsolicited flow to them.

### The only feedback: ICMP

When a datagram arrives for a port with no socket, the host should answer with an ICMP Port Unreachable message [@rfc1122]. This is UDP's equivalent of a TCP RST, with three differences:

1. It is asynchronous. The send already succeeded; the error surfaces on a later call on the same socket, as `ECONNREFUSED` on Linux, and it may refer to an earlier datagram [@linux-udp7].
2. It is unreliable. ICMP is increasingly filtered by middleboxes, and RFC 8085 says an application should not rely on receiving it [@rfc8085]. Linux rate-limits the Destination Unreachable messages it sends by default [@linux-ip-sysctl].
3. It is spoofable and possibly transient, so applications should validate it and not abort a session on one unreachable message [@rfc8085].

The Linux man page says such errors are passed to the application even when the socket is not connected [@linux-udp7]. It is commonly reported that in practice an unconnected Linux socket sees them only with `IP_RECVERR` set; this guide could not confirm that against the kernel source, so test it if you depend on it.

Silence therefore means nothing. No error is equally consistent with delivery, with loss on the path, with a firewall dropping the packet, and with a full buffer at the receiver.

### Receive buffers: where datagrams die quietly

Arriving datagrams queue in the socket's receive buffer until the application reads them. UDP has no window to push back on the sender, so when the application falls behind, the kernel drops what does not fit. The buffer size comes from `SO_RCVBUF`: the default is `net.core.rmem_default`, a request is capped at `net.core.rmem_max`, and the kernel doubles the value you set to account for its own bookkeeping [@linux-socket7]. Node exposes it as the `recvBufferSize` option of `dgram.createSocket()` [@node-dgram]. The `SO_RXQ_OVFL` option makes the kernel report, with each received datagram, how many were dropped by the socket since it was created [@linux-socket7].

### Middleboxes invent connections

NATs, stateful firewalls and load balancers need to know which datagrams belong together, and UDP gives them no SYN or FIN. So they create state on the first datagram of a 5-tuple and delete it after a period of silence [@rfc8085].

| Device | Idle timeout for UDP state | Source |
|---|---|---|
| NAT (requirement) | Must not be under 2 minutes (shorter timers are permitted for specific well-known destination ports); default of 5 minutes or more recommended. Outbound packets must refresh it; inbound refresh is optional | [@rfc4787] |
| NAT (deployed) | Many use less than the required 2 minutes | [@rfc8085] |
| AWS security group | 30 s for a flow seen in one direction or with a single request-response; 180 s once it has seen more than one exchange ("stream") | [@aws-sg-conntrack] |
| AWS Network Load Balancer | 120 s, not configurable. A datagram after that is a new flow and is routed to a new target | [@aws-nlb] |

After the state is gone, the next outbound datagram simply creates new state, but an inbound datagram, such as a server's late reply or push, is dropped [@rfc8085]. A security group with fully open rules in both directions does not track the flow at all [@aws-sg-conntrack]. Mapping behaviour and traversal: [NAT](topic:nat).

### No congestion control, and no return-address check

Nothing slows a UDP sender down. RFC 8085 asks applications to do it themselves: bulk senders should implement congestion control comparable to TCP's, and low-volume senders that keep no round-trip estimate should send no more than one datagram every 3 seconds to a destination [@rfc8085]. QUIC and media stacks carry their own congestion control for this reason ([TCP congestion control](topic:tcp-congestion-control) covers the algorithms).

There is also no handshake to prove the sender owns its source address, and a source address is easily spoofed [@rfc8085]. A service that answers a small request with a large response can be aimed at a victim by forging the victim's address: a reflection and amplification attack. RFC 8085 tells such services to authenticate the sender before sending large responses, or to limit them [@rfc8085]. Details: [DDoS mitigation](topic:ddos-mitigation).

## Practical examples

The outputs below show the documented format; they are illustrative, not captured from a live system.

### Size arithmetic

```
IPv4, 1500-byte MTU:      1500 - 20 (IP)  - 8 (UDP) = 1472 bytes
IPv6, 1500-byte MTU:      1500 - 40 (IP)  - 8 (UDP) = 1452 bytes
IPv4, unknown path:        576 - 20       - 8       =  548 bytes
IPv6, unknown path:       1280 - 40       - 8       = 1232 bytes
```

A tunnel or VPN on the path lowers the first two by its own overhead ([VPNs and tunnelling](topic:vpn-tunneling)). 1,232 is also the UDP size that 1.1.1.1 advertises in the [DNS](topic:dns) examples. A 4,000-byte datagram on a 1500-byte IPv4 path becomes three packets, and the receiver sees either all 4,000 bytes or nothing.

### A request/response client in Node

```js
import dgram from 'node:dgram';

const sock = dgram.createSocket({ type: 'udp4', recvBufferSize: 1 << 20 });
sock.connect(8125, '10.0.3.17', () => {
  const timer = setTimeout(() => { /* retry with backoff, or give up */ }, 1000);
  sock.once('message', (msg, rinfo) => { clearTimeout(timer); /* use msg */ });
  sock.send(Buffer.from('ping'), (err) => { /* local errors only */ });
});
sock.on('error', (err) => { /* e.g. ECONNREFUSED from an earlier send */ });
```

- `connect()` exchanges no packets; it sets the peer and filters replies [@node-dgram].
- The `send` callback reports that the datagram was handed to the OS (or a DNS or local error), never that it arrived [@node-dgram].
- The timeout is mandatory: it is the only loss detection there is. One second is the initial value RFC 8085 recommends when no round-trip estimate exists [@rfc8085].
- Node's documentation warns that a datagram larger than the receiver's MTU "will not work" and is dropped without informing the sender [@node-dgram].

### Watching UDP on the wire

```
$ tcpdump -ni any udp port 8125
IP 10.0.1.5.48211 > 10.0.3.17.8125: UDP, length 42
$ tcpdump -ni any 'icmp[icmptype] = icmp-unreach'
IP 10.0.3.17 > 10.0.1.5: ICMP 10.0.3.17 udp port 8125 unreachable, length 78
```

`-n` stops address and port name lookups [@tcpdump1]. The second filter shows ICMP unreachable messages, the only evidence that a host rejected a datagram [@pcap-filter7]. For IPv4, a `port` filter matches only unfragmented datagrams and first fragments, because later fragments contain no higher-level header; fragmentation details print only with `-v` [@pcap-filter7] [@tcpdump1]. To see whether fragments exist at all, filter by host and protocol instead of port.

### Finding receive drops

```
$ ss -uanpm
UNCONN 0 0 0.0.0.0:8125 0.0.0.0:* users:(("statsd",pid=812,fd=6))
   skmem:(r0,rb212992,t0,tb212992,f4096,w0,o0,bl0,d1873)
```

`-u` UDP, `-a` all sockets, `-n` numeric, `-p` owning process, `-m` socket memory [@ss8]. In `skmem`, `rb` is the receive buffer limit, `r` the memory currently used by queued packets, and `d` the socket's drop counter [@ss8]. A `d` value that rises under load means the application is not reading fast enough for its buffer.

## Failure modes

| Symptom | Cause | Confirm with |
|---|---|---|
| Metrics, logs or telemetry missing; sender reports no errors | Wrong address or port, a firewall drop, or nothing listening; UDP send succeeds regardless [@rfc8085] | `tcpdump` on the receiver for the port; on the sender for ICMP unreachable [@pcap-filter7] |
| Loss only under load, receiver CPU-bound | Receive buffer overflow; datagrams dropped at the socket [@linux-socket7] | `d` rising in `ss -uam` [@ss8] |
| Small messages work, large ones never arrive | Datagram exceeds the path MTU and fragments are dropped by a firewall, NAT or load balancer [@rfc8900] | Send sizes either side of the MTU arithmetic; capture by host and look for fragments with `tcpdump -v` [@tcpdump1] |
| Server-to-client messages stop after a quiet period; client-initiated traffic recovers | NAT, security group or load balancer state idled out [@rfc8085] [@aws-sg-conntrack] | Compare the silent interval with the device's timeout; a keepalive shorter than it removes the symptom |
| Session state lost mid-stream behind an NLB after a pause | Flow idled past 120 s and was re-hashed to another target [@aws-nlb] | Target-side logs show the same client arriving at a new target |
| `ECONNREFUSED` from a UDP `send` or `recv` | ICMP Port Unreachable for an earlier datagram on this socket [@linux-udp7] | Nothing is bound to that port on the destination: `ss -uan` there [@ss8] |
| Replies ignored by the client | Server answered from a different address than the request's destination [@rfc1122] | Capture on the client: reply source differs from request destination |
| QUIC or HTTP/3 never used on some networks | UDP blocked on the path, or the path cannot carry 1,200-byte datagrams, below which QUIC must not be used [@rfc9000] | Capture shows outbound UDP datagrams with no replies while TCP to the same host works |
| Sudden inbound flood of large UDP responses you never asked for | Reflection attack using your address as the forged source [@rfc8085] | Source ports are well-known services; no matching outbound requests |

## Trade-offs

**UDP or TCP for your own protocol.** UDP gives message boundaries, no connection setup and no head-of-line blocking between messages, and it leaves you to write timeouts, retries, duplicate handling, ordering and rate limiting. RFC 8085's own advice is to use a full transport where feasible [@rfc8085]. Raw UDP fits when a late message is worthless (media, game state), when one small request gets one small response (DNS), or when occasional loss is acceptable (metrics). Otherwise use TCP, or QUIC if you need multiplexed streams.

**Message size.** Staying within 1,232 bytes (548 if you assume nothing about an IPv4 path) avoids fragmentation but forces you to split larger messages yourself. Sending up to 1,472 is fine inside one VPC or data centre with a known MTU and fails through tunnels. Relying on IP fragmentation costs nothing to implement and is the option RFC 8900 tells new protocols not to choose [@rfc8900].

**Keepalive interval.** A keepalive keeps middlebox state alive at the price of traffic, battery and, in a cloud, tracked-connection capacity. RFC 8085 does not recommend keepalives for general use, and where they are needed says not to send them more often than every 15 seconds [@rfc8085]. Pick the interval from the shortest timeout on your path: under 30 s if a one-directional flow must survive an AWS security group, under 120 s for an NLB [@aws-sg-conntrack] [@aws-nlb]. The alternative is to design the protocol so the client can re-establish state at any time, which RFC 8085 asks for in any case [@rfc8085].

**Bigger buffers or faster reads.** Raising `SO_RCVBUF` absorbs bursts but only delays drops if the average arrival rate exceeds what the application reads; it also adds latency for whatever sits in the queue [@linux-socket7].

## Troubleshooting

1. **Prove the datagram left.** `tcpdump -ni any udp port <port>` on the sender [@tcpdump1]. Nothing there: the application is not sending, or name resolution failed first. A send callback error means the local send failed; the remote side never reports back over UDP, so its absence proves nothing about delivery (inference: the Node page documents silent drops, not the callback's error cases) [@node-dgram].
2. **Prove it arrived.** The same capture on the receiver. Seen on the sender but not the receiver: a device between them dropped it. Check security groups, network ACLs and route tables for UDP specifically; a rule that allows TCP on a port does not allow UDP.
3. **Arrived but the application did not see it.** Check that something is bound to the port and address (`ss -uanp`), then check the drop counter with `ss -uam` [@ss8]. A socket bound to `127.0.0.1` receives nothing from the network.
4. **Look for ICMP.** `tcpdump -ni any 'icmp[icmptype] = icmp-unreach'` on the sender [@pcap-filter7]. A port unreachable names the host that rejected the datagram [@rfc1122]. Its absence proves nothing [@rfc8085].
5. **Test by size.** If small payloads pass and large ones do not, compute the single-packet limit for the path and send just under and just over it. Failure exactly at the boundary is fragmentation being dropped [@rfc8900]; fix the message size, not the firewall.
6. **Test by time.** If traffic fails only after a pause, compare the pause with the idle timeouts in the table above. Reproduce by waiting slightly less and slightly more than the suspected timeout.
7. **Check the return path.** For a request that is received and answered but whose reply never arrives, capture on both ends and compare the reply's source address and port with the request's destination [@rfc1122].

## Related topics

- [TCP](topic:tcp): everything UDP omits, and the cost of having it.
- [DNS resolution](topic:dns): the most common UDP protocol, including the size limit and TCP fallback.
- [ICMP, MTU and fragmentation](topic:icmp-mtu): path MTU discovery and why filtered ICMP causes black holes.
- [Ports, sockets and the connection tuple](topic:sockets-ports): binding, ephemeral ports and `SO_REUSEPORT`, for UDP as well as TCP.
- [NAT](topic:nat): mapping and filtering behaviour, and traversal.
- [QUIC](topic:quic): a complete transport built on UDP.

Defer: multicast and broadcast, UDP-Lite, DTLS, and the Linux segmentation offloads (`UDP_SEGMENT`, `UDP_GRO`) unless you are writing a high-throughput UDP server.
