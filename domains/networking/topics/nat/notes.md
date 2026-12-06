---
domain: networking
topic: nat
type: notes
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
      - quote: "A default value of five minutes or more for the NAT UDP mapping timer is RECOMMENDED"
        supports: "default of five minutes or more is recommended"
      - quote: "A NAT MUST have an \"Endpoint-Independent Mapping\" behavior"
        supports: "RFC 4787 requires endpoint-independent mapping"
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
  - id: aws-nat-troubleshoot
    title: "Amazon VPC User Guide: Troubleshoot NAT gateways"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-troubleshooting.html
    org: AWS
    accessed: 2026-12-03
    section: "Internet connection drops after 350 seconds; Cannot initiate more connections; TCP connection to a destination fails"
    kind: official-docs
    anchors:
      - quote: "idle for 350 seconds or more, the connection times out"
        supports: "AWS NAT gateway idle timeout is 350 seconds"
      - quote: "a NAT gateway returns an RST packet to any resources behind the NAT gateway that attempt to continue the connection"
        supports: "After timeout the NAT gateway answers later packets with RST, not FIN"
  - id: aws-nat-metrics
    title: "NAT gateway metrics and dimensions"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/metrics-dimensions-nat-gateway.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "there was no activity for the last 350 seconds"
        supports: "IdleTimeoutCount: connections move to idle after 350 s without activity"
      - quote: "The number of times the NAT gateway could not allocate a source port"
        supports: "ErrorPortAllocation counts failed source-port allocations"
  - id: aws-nat-basics
    title: "NAT gateway basics (Amazon VPC User Guide)"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-basics.html
    org: AWS
    accessed: 2026-12-03
    kind: official-docs
    anchors:
      - quote: "You are limited to associating 2 Elastic IP addresses to your public NAT gateway by default"
        supports: "Public NAT gateway defaults to 2 Elastic IPs; quota request can raise it"
      - quote: "Each IPv4 address can support up to 55,000 simultaneous connections to each unique destination."
        supports: "AWS NAT gateway connections: each IPv4 address supports up to 55,000 simultaneous connections to each unique destination (IP, port, protocol)"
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
    org: AWS
    accessed: 2026-12-03
    kind: official-docs
---

## Core ideas

- Source NAT with port translation (NAPT) lets many private hosts share one public address by rewriting the source address and port and remembering the mapping [@rfc3022].
- The mapping table is state. No mapping means no way to forward an inbound packet, so connections work outbound only unless a static mapping exists [@rfc3022].
- State is finite and expires: ports per destination run out, idle entries are removed.
- Failures show up as hangs after idle time and as intermittent connect failures under load, not as clean errors.
- Peers behind NAT cannot accept connections unaided; traversal relies on both sides sending outward first.

## Key mechanisms

- Outbound packet: rewrite source IP and port, fix the checksums, store the mapping [@rfc3022].
- Return packet: look up the mapping, rewrite the destination back. ICMP errors carry an embedded packet header that also needs rewriting [@rfc3022].
- Mapping behaviour [@rfc4787]: endpoint-independent (same external address and port for every destination), address-dependent, or address-and-port-dependent. RFC 4787 requires the first.
- Filtering behaviour [@rfc4787]: which inbound sources may use a mapping (endpoint-independent, address-dependent, address-and-port-dependent).
- Hole punching (derivation from the mapping model, not a sourced description of STUN/ICE): both peers send outward so each NAT creates a mapping. Endpoint-independent mapping keeps a learned external address valid for other peers [@rfc4787].
- Protocols that put addresses in the payload (FTP) need an application-level gateway [@rfc3022].

## Facts worth remembering

| Fact | Value | Source |
|---|---|---|
| UDP mapping timer minimum | not less than 2 minutes; default of 5 minutes or more recommended | [@rfc4787] |
| TCP established idle timeout minimum | 2 h 4 min (RFC 5382; updated by RFC 7857) | [@rfc5382] |
| TCP transitory idle timeout minimum | 4 min | [@rfc5382] |
| AWS NAT gateway idle timeout | 350 s, then RST to the sender on later packets | [@aws-nat-troubleshoot] |
| AWS NAT gateway connections | each IPv4 address supports up to 55,000 simultaneous connections to each unique destination (IP, port, protocol) | [@aws-nat-basics] |
| AWS NAT gateway addresses | zonal: up to 8 per gateway; default quota 2 Elastic IPs on a public gateway; regional: up to 32 per zone | [@aws-nat-basics][@natgw-regional] |
| AWS NAT gateway scope | standard gateways are zonal; regional gateways (announced Nov 2025) span zones, need no public subnet, no private NAT | [@natgw-regional][@whatsnew-regional-nat] |
| Fragments through AWS NAT gateway | not supported for TCP or ICMP | [@aws-nat-troubleshoot] |

## Common misconceptions

- "NAT is a firewall." It drops unsolicited inbound as a side effect of having no mapping; RFC 4787 treats filtering as a separate, configurable behaviour [@rfc4787].
- "Idle connections stay open until a keepalive fails." The RFC floor is long, but implementations choose their own, such as 350 s on AWS [@aws-nat-troubleshoot].
- "A timed-out connection gets a FIN." AWS NAT gateways answer later packets with RST, not FIN [@aws-nat-troubleshoot].

## Practical implications

- Set TCP keepalive or application heartbeats below the NAT idle timeout; set connection-pool max idle below it too [@aws-nat-troubleshoot].
- Watch ErrorPortAllocation (non-zero means the gateway could not allocate a source port) and IdleTimeoutCount [@aws-nat-metrics].
- Add NAT addresses or spread clients across gateways to raise per-destination connection capacity [@aws-nat-basics] [@aws-nat-troubleshoot].
- Do not ping or connect to a NAT gateway as a target; it only passes traffic from private subnets outward [@aws-nat-troubleshoot].

## Terminology

- **NAPT**: NAT that translates address and transport port.
- **Mapping**: table entry binding internal and external address and port.
- **Hairpinning**: two hosts behind one NAT reaching each other via the external address [@rfc4787].
- **Hole punching**: simultaneous outbound packets that open mappings on both sides.
