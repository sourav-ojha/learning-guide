---
domain: networking
topic: nat
type: guide
title: NAT
updated: 2026-12-03
references:
  - id: rfc3022
    title: "RFC 3022: Traditional IP Network Address Translator (Traditional NAT)"
    url: https://www.rfc-editor.org/rfc/rfc3022
    org: IETF
    accessed: 2026-12-02
    section: "2.2 Overview of NAPT; 4 Packet Translations; 6 NAT limitations"
    kind: spec
  - id: rfc4787
    title: "RFC 4787: Network Address Translation (NAT) Behavioral Requirements for Unicast UDP"
    url: https://www.rfc-editor.org/rfc/rfc4787
    org: IETF
    accessed: 2026-12-02
    section: "4.1 Address and Port Mapping; 4.3 Mapping Refresh; 5 Filtering Behavior; 6 Hairpinning"
    kind: spec
    anchors:
      - quote: "A NAT UDP mapping timer MUST NOT expire in less than two minutes"
        supports: "UDP mapping timer floor of two minutes"
      - quote: "A NAT MUST have an \"Endpoint-Independent Mapping\" behavior"
        supports: "RFC 4787 requires endpoint-independent mapping"
      - quote: "REQ-9: A NAT MUST support \"Hairpinning\"."
        supports: "Hairpinning, two hosts behind one NAT talking via the external address, is a separate behaviour NAT devices must support"
  - id: rfc5382
    title: "RFC 5382: NAT Behavioral Requirements for TCP"
    url: https://www.rfc-editor.org/rfc/rfc5382
    org: IETF
    accessed: 2026-12-02
    section: "REQ-4 unsolicited inbound SYN; REQ-5 idle timeouts (updated by RFC 7857, not read)"
    kind: spec
    anchors:
      - quote: "MUST NOT be less than 2 hours 4 minutes"
        supports: "TCP established-connection idle timeout minimum of 2 hours 4 minutes"
      - quote: "A NAT MUST NOT respond to an unsolicited inbound SYN packet for at least 6 seconds after the packet is received"
        supports: "Unsolicited inbound SYN is not answered for at least 6 seconds"
      - quote: "the NAT SHOULD send an ICMP Port Unreachable error (Type 3, Code 3) for the original SYN, unless REQ-4a applies"
        supports: "After the interval a NAT should send ICMP port unreachable for the unsolicited SYN"
      - quote: "The NAT MUST silently drop the original SYN packet if sending a response violates the security policy of the NAT"
        supports: "Silent drop is required when responding violates the NAT's security policy"
  - id: aws-nat-troubleshoot
    title: "Amazon VPC User Guide: Troubleshoot NAT gateways"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-troubleshooting.html
    org: AWS
    accessed: 2026-12-03
    section: "Internet connection drops after 350 seconds; Cannot initiate more connections; TCP connection to a destination fails; IPsec connection cannot be established"
    kind: official-docs
    anchors:
      - quote: "idle for 350 seconds or more, the connection times out"
        supports: "AWS NAT gateway idle timeout is 350 seconds"
      - quote: "a NAT gateway returns an RST packet to any resources behind the NAT gateway that attempt to continue the connection"
        supports: "After timeout the NAT gateway answers later packets with RST, not FIN"
      - quote: "Check that there are no other route table entries that route all or part of the internet traffic to another device instead of the NAT gateway."
        supports: "Check the route table: the private subnet must route to the NAT gateway and nothing more specific must override it"
      - quote: "Your instance must be in a private subnet with a route table that routes internet traffic to the NAT gateway."
        supports: "the private subnet must route to the NAT gateway"
  - id: aws-nat-metrics
    title: "NAT gateway metrics and dimensions"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/metrics-dimensions-nat-gateway.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "there was no activity for the last 350 seconds"
        supports: "IdleTimeoutCount: connections move to idle after 350 s without activity"
  - id: aws-nat-basics
    title: "NAT gateway basics (Amazon VPC User Guide)"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-basics.html
    org: AWS
    accessed: 2026-12-03
    kind: official-docs
    volatility: fast
    verify_by: 2027-06-01
    anchors:
      - quote: "Each IPv4 address can support up to 55,000 simultaneous connections to each unique destination"
        supports: "NAT gateway 55,000 limit applies per IPv4 address and unique destination, not per gateway"
      - quote: "A unique destination is identified by a unique combination of destination IP address, the destination port, and protocol"
        supports: "A destination is the tuple (destination IP, port, protocol)"
      - quote: "up to 8 IPv4 addresses"
        supports: "Zonal NAT gateway address limit"
      - quote: "You are limited to associating 2 Elastic IP addresses to your public NAT gateway by default"
        supports: "Public NAT gateway defaults to 2 Elastic IPs"
      - quote: "You can increase this limit by requesting a quota adjustment."
        supports: "A quota adjustment request can raise the Elastic IP limit"
  - id: natgw-regional
    title: "Regional NAT gateways for automatic multi-AZ expansion (Amazon VPC User Guide)"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateways-regional.html
    org: AWS
    accessed: 2026-12-03
    kind: official-docs
    anchors:
      - quote: "support up to 32 IP addresses per Availability Zone"
        supports: "Regional NAT gateway supports up to 32 addresses per zone"
      - quote: "Regional NAT gateways do not support private NAT"
        supports: "Regional NAT gateways do not support private NAT"
  - id: whatsnew-regional-nat
    title: "AWS NAT Gateway regional availability (What's New, 19 Nov 2025)"
    url: https://aws.amazon.com/about-aws/whats-new/2025/11/aws-nat-gateway-regional-availability
    anchors:
      - quote: "automatically expands and contracts across availability zones (AZs) in your Virtual Private Cloud (VPC) based on your workload presence"
        supports: "regional NAT gateway expands across AZs with workload"
      - quote: "You do not need a public subnet to host a regional NAT Gateway"
        supports: "regional NAT gateway needs no public subnet"
      - quote: "AWS NAT Gateway now supports regional availability Posted on: Nov 19, 2025"
        supports: "regional NAT gateway announced November 2025"
    org: AWS
    accessed: 2026-12-03
    kind: official-docs
---

## Why it matters

Every private-subnet workload that calls the internet goes through a NAT device. It explains why outbound calls hang after a quiet period, why a burst of calls to one API fails intermittently, and why you cannot dial into a laptop or a pod behind it.

## The 80/20

- A NAT rewrites source address and port on the way out and keeps a table to reverse it on the way back [@rfc3022]. The table is the whole story: no entry, no forwarding.
- Entries expire. A connection idle past the timeout is forgotten silently, and the next packet is dropped or reset. On AWS NAT gateways the idle timeout is 350 seconds [@aws-nat-troubleshoot].
- Entries are bounded. The port space is finite; AWS documents up to 55,000 simultaneous connections per IPv4 address to each unique destination (IP, port, protocol) [@aws-nat-basics], and an `ErrorPortAllocation` metric for exhaustion [@aws-nat-metrics].
- Inbound-initiated connections need a static mapping or a relay. Peer-to-peer traversal works by both sides sending first [@rfc4787].
- Fix idle problems with keepalives shorter than the timeout; fix exhaustion with more addresses, fewer connections, or connection reuse.

Defer: STUN, TURN and ICE, carrier-grade NAT, NAT64, and application-level gateways beyond FTP.

## How it works

### Translation with ports

Plain address translation would need one public address per private host. NAPT instead maps each (private IP, port) pair to the shared public address and a unique port, so the port is the multiplexing key [@rfc3022]. Illustration (example addresses):

```
10.0.1.5:51000 -> 93.184.216.34:443    from the instance
   NAT table: 10.0.1.5:51000 <-> 203.0.113.7:1024
203.0.113.7:1024 -> 93.184.216.34:443  on the wire
```

The NAT also rewrites IP and TCP/UDP checksums, and ICMP errors that embed a copy of the original header [@rfc3022]. Protocols that carry addresses inside the payload, such as FTP, need an application-level gateway to rewrite them [@rfc3022].

### State and timeouts

The table entry is created by the first outbound packet and removed on close or idle timeout. RFC 4787 sets a UDP floor of two minutes and recommends five or more; the refresh must happen on outbound traffic [@rfc4787]. For TCP, RFC 5382 requires an established-connection idle timeout of at least 2 hours 4 minutes and 4 minutes for partly open or closing connections; RFC 7857 updates that document and I did not read it [@rfc5382]. Real devices choose their own: AWS drops at 350 seconds and answers later packets from the private side with RST, not FIN [@aws-nat-troubleshoot]. Your client therefore sees `connection reset` on the next write, or a hang if the reply path is what was lost.

### Mapping and filtering behaviour

RFC 4787 splits NAT behaviour into mapping (is the external address and port reused across destinations) and filtering (who may send to a mapping). It requires endpoint-independent mapping [@rfc4787]. The practical consequence, a derivation from that model: with endpoint-independent mapping, an address learned from one helper server stays valid for other peers, which is what makes hole punching possible; with address-dependent mapping it often does not, and traffic needs a relay [@rfc4787].

### Inbound traffic

A packet with no mapping has nothing to be translated to. RFC 5382 says a NAT must not respond to an unsolicited inbound SYN for at least 6 seconds, after which it should send ICMP port unreachable, and must silently drop the SYN if responding violates its security policy [@rfc5382]. RFC 3022 describes inbound sessions as reachable only through static mappings [@rfc3022]. Hairpinning, two hosts behind one NAT talking via the external address, is a separate behaviour NAT devices must support [@rfc4787].

### Cloud NAT gateways

An AWS NAT gateway only passes traffic from a private subnet outward; it does not answer pings and is not a target [@aws-nat-troubleshoot]. It does not support IP fragmentation for TCP or ICMP, and it does not support IPsec directly, so use NAT-T over UDP [@aws-nat-troubleshoot]. Each IPv4 address supports up to 55,000 simultaneous connections to each unique destination (destination IP, port and protocol) [@aws-nat-basics]. Add addresses to raise that: a zonal gateway takes up to 8 (1 primary, 7 secondary), and a public gateway is limited to 2 Elastic IPs by default, which a quota request can raise [@aws-nat-basics]. That is the standard, zonal gateway, created in one Availability Zone [@aws-nat-basics]. Since November 2025 AWS also offers regional NAT gateways, which expand across zones with your workload and need no public subnet [@whatsnew-regional-nat], support up to 32 addresses per zone, and do not support private NAT [@natgw-regional]. The rest of this guide describes zonal gateways.

## Practical examples

Read the CloudWatch metrics that map to the failure modes [@aws-nat-metrics]:

| Metric | Reading |
|---|---|
| `ErrorPortAllocation` (Sum) | greater than zero means the gateway could not allocate a source port |
| `IdleTimeoutCount` (Sum) | connections moved to idle after 350 s with no activity; a rising value suggests clients reusing stale connections |
| `ActiveConnectionCount` (Max) | concurrent TCP connections |
| `ConnectionAttemptCount` vs `ConnectionEstablishedCount` | established below attempted means SYNs got no response |

Worked calculation (derivation): the limit is per destination. If every request opens a new connection to one API endpoint and each lasts 2 s, one address sustains roughly 27,500 new requests per second to that endpoint (55,000 / 2), ignoring teardown state. Connections to other destinations count separately. The 2 s figure is invented for the arithmetic.

Keepalive on Linux below the idle timeout (practice, tune to your stack):

```
sysctl -w net.ipv4.tcp_keepalive_time=300
```

Your application must also enable `SO_KEEPALIVE`; the sysctl only sets the default timing.

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Long-lived connection fails after quiet period; next write gets RST | NAT idle timeout (350 s on AWS) [@aws-nat-troubleshoot] | `IdleTimeoutCount` rises; failures at about the same idle age |
| Some connections to one destination fail, existing ones fine | Port or connection limit [@aws-nat-troubleshoot] | `ErrorPortAllocation` greater than 0 |
| Large responses from one host hang, small ones work | Fragmented responses not supported by the gateway [@aws-nat-troubleshoot] | `tcpdump` from a public-subnet instance; see [ICMP and MTU](topic:icmp-mtu) |
| Inbound connect from outside times out | No mapping | Nothing in the NAT table; use a load balancer or static mapping |
| Intermittent resets to a server with many clients behind one NAT | Remote `tcp_tw_recycle` (AWS documents the issue) [@aws-nat-troubleshoot] | Check the remote sysctl, or test with `tcp_timestamps` off |

## Trade-offs

- One zonal NAT gateway per zone costs more but avoids cross-zone paths and spreads port capacity; one shared gateway is cheaper and a single point of failure (decision framing, derived from the per-zone limits in [@aws-nat-troubleshoot]). A regional gateway removes the per-zone bookkeeping [@natgw-regional].
- Connection reuse and pooling cut port use but make idle timeouts matter; see [connection management](topic:connection-management).
- More NAT addresses raise capacity but each is another address for remote allow-lists.
- IPv6 removes the need for translation, though you still need stateful filtering; see [IPv6](topic:ipv6).

## Troubleshooting

1. Is it all destinations or one? One destination suggests port or connection limits; all, a routing or gateway problem.
2. Does it fail after a quiet period? Compare idle age with the timeout.
3. Check the route table: the private subnet must route to the NAT gateway and nothing more specific must override it [@aws-nat-troubleshoot].
4. Check `ErrorPortAllocation`, `IdleTimeoutCount`, and `PacketsDropCount` [@aws-nat-metrics].
5. Capture on both sides if you operate the NAT; see [troubleshooting method](topic:troubleshooting-method).

## Related topics

- [VPC fundamentals](topic:vpc-fundamentals): routes that send traffic to the gateway.
- [Connection management](topic:connection-management): keepalives and pool lifetimes.
- [IPv6](topic:ipv6): end-to-end addressing without translation.
- [Sockets and ports](topic:sockets-ports): the port space that NAPT multiplexes.
- Defer: STUN, TURN, ICE, CGNAT.
