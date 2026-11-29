---
domain: networking
topic: packet-journey
type: notes
title: Layered models and the journey of a packet
updated: 2026-11-30
references:
  - id: rfc1122
    title: "RFC 1122: Requirements for Internet Hosts -- Communication Layers"
    url: https://www.rfc-editor.org/rfc/rfc1122
    org: IETF
    author: R. Braden (Ed.)
    published: 1989-10
    accessed: 2026-11-30
    section: "1.1.3 Internet Protocol Suite; 1.3.3 Terminology; 3.3.1 Routing Outbound Datagrams"
    kind: spec
  - id: rfc791
    title: "RFC 791: Internet Protocol"
    url: https://www.rfc-editor.org/rfc/rfc791
    org: IETF
    published: 1981-09
    accessed: 2026-11-30
    section: "3.1 Internet Header Format"
    kind: spec
  - id: rfc826
    title: "RFC 826: An Ethernet Address Resolution Protocol"
    url: https://www.rfc-editor.org/rfc/rfc826
    org: IETF
    author: David C. Plummer
    published: 1982-11
    accessed: 2026-11-30
    section: "Packet Generation; An Example"
    kind: spec
  - id: rfc894
    title: "RFC 894: A Standard for the Transmission of IP Datagrams over Ethernet Networks"
    url: https://www.rfc-editor.org/rfc/rfc894
    org: IETF
    author: Charles Hornig
    published: 1984-04
    accessed: 2026-11-30
    section: "Frame Format"
    kind: spec
  - id: rfc1812
    title: "RFC 1812: Requirements for IP Version 4 Routers"
    url: https://www.rfc-editor.org/rfc/rfc1812
    org: IETF
    author: F. Baker (Ed.)
    published: 1995-06
    accessed: 2026-11-30
    section: "1 Introduction; 5.3.1 Time to Live (TTL)"
    kind: spec
  - id: rfc3022
    title: "RFC 3022: Traditional IP Network Address Translator (Traditional NAT)"
    url: https://www.rfc-editor.org/rfc/rfc3022
    org: IETF
    author: P. Srisuresh, K. Egevang
    published: 2001-01
    accessed: 2026-11-30
    section: "2.2 Overview of NAPT; 4.1 Header Manipulations"
    kind: spec
  - id: rfc9293
    title: "RFC 9293: Transmission Control Protocol (TCP)"
    url: https://www.rfc-editor.org/rfc/rfc9293
    org: IETF
    author: W. Eddy (Ed.)
    published: 2022-08
    accessed: 2026-11-30
    section: "3.1 Header Format; 3.5 Establishing a Connection; 3.5.2 Reset Generation"
    kind: spec
  - id: rfc1035
    title: "RFC 1035: Domain Names - Implementation and Specification"
    url: https://www.rfc-editor.org/rfc/rfc1035
    org: IETF
    author: P. Mockapetris
    published: 1987-11
    accessed: 2026-11-30
    section: "4.2 Transport"
    kind: spec
  - id: rfc8446
    title: "RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3"
    url: https://www.rfc-editor.org/rfc/rfc8446
    org: IETF
    author: E. Rescorla
    published: 2018-08
    accessed: 2026-11-30
    section: "1.2 Major Differences from TLS 1.2; 2 Protocol Overview"
    kind: spec
  - id: rfc9110
    title: "RFC 9110: HTTP Semantics"
    url: https://www.rfc-editor.org/rfc/rfc9110
    org: IETF
    author: R. Fielding (Ed.), M. Nottingham (Ed.), J. Reschke (Ed.)
    published: 2022-06
    accessed: 2026-11-30
    section: "3.7 Intermediaries; 4.2.2 https URI Scheme; 15.6.3 502 Bad Gateway"
    kind: spec
  - id: linux-if-ether
    title: "Linux kernel source: include/uapi/linux/if_ether.h"
    url: https://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git/plain/include/uapi/linux/if_ether.h
    org: The Linux Kernel
    accessed: 2026-11-30
    section: "ETH_ALEN, ETH_HLEN, ETH_DATA_LEN"
    kind: other
  - id: linux-bridge
    title: "Ethernet Bridging"
    url: https://docs.kernel.org/networking/bridge.html
    org: The Linux Kernel
    accessed: 2026-11-30
    section: "Introduction"
    kind: official-docs
  - id: ms-osi
    title: "Windows network architecture and the OSI model"
    url: https://learn.microsoft.com/en-us/windows-hardware/drivers/network/windows-network-architecture-and-the-osi-model
    org: Microsoft
    accessed: 2026-11-30
    kind: official-docs
  - id: aws-alb
    title: "What is an Application Load Balancer?"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/introduction.html
    org: Amazon Web Services
    accessed: 2026-11-30
    section: "Application Load Balancer overview"
    kind: official-docs
  - id: aws-nlb
    title: "What is a Network Load Balancer?"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/network/introduction.html
    org: Amazon Web Services
    accessed: 2026-11-30
    section: "Network Load Balancer overview"
    kind: official-docs
  - id: curl-manpage
    title: "curl.1 the man page"
    url: https://curl.se/docs/manpage.html
    org: curl project
    accessed: 2026-11-30
    section: "-w, --write-out; EXIT CODES"
    kind: official-docs
---

## Core ideas

- **Four layers, OSI numbers.** The Internet suite has link, internet, transport and application layers [@rfc1122]. Engineers name them with OSI numbers: L2 data link, L3 network, L4 transport [@ms-osi], L7 application [@aws-alb].
- **Encapsulation.** Each layer prepends a header and treats what is above as payload: HTTP in TLS in a TCP segment in an IP datagram in an Ethernet frame [@rfc1122].
- **Each device reads to a fixed depth:** switch L2, router L3, NAT and L4 balancer L3 and L4, L7 proxy everything.
- **Addresses have different lifetimes.** MAC addresses change at every router hop; IP addresses survive until a NAT or proxy; a TCP or TLS session ends at the first device that terminates it.
- **Stages are ordered.** DNS, route decision, ARP, TCP, TLS, HTTP. The first stage that fails names the layer to debug.

## Key mechanisms

Trace of `curl https://example.com/`:

| # | Step | Protocol | Result |
|---|---|---|---|
| 1 | Resolve the name | DNS, normally UDP port 53 [@rfc1035] | an IP address ([DNS](topic:dns)) |
| 2 | Local or remote? | IP: compare destination with own address under the mask [@rfc1122] | next hop: the destination itself, or a gateway |
| 3 | Next hop's MAC | ARP: broadcast request, unicast reply [@rfc826] | frame addressed to the gateway's MAC |
| 4 | Connect | TCP SYN, SYN+ACK, ACK [@rfc9293] | connection after 1 round trip ([TCP](topic:tcp)) |
| 5 | Secure | TLS 1.3 ClientHello, ServerHello; encrypted after ServerHello [@rfc8446] | keys after 1 more round trip ([TLS](topic:tls)) |
| 6 | Request | HTTP `GET /` to port 443 by default [@rfc9110] | first response byte ([HTTP](topic:http)) |

What each device does to a packet passing through:

| Device | Decides on | Rewrites |
|---|---|---|
| Switch | destination MAC [@linux-bridge] | nothing above L2 |
| Router | destination IP | strips and replaces the L2 header, decrements TTL [@rfc1812], so the IP checksum is recomputed [@rfc791] |
| NAT (NAPT) | IPs and ports | source IP and source port outbound, plus IP and TCP/UDP checksums [@rfc3022] |
| L4 load balancer | IPs and ports [@aws-nlb] | picks a target per connection; never parses HTTP |
| L7 proxy | the HTTP request | terminates TCP and TLS, opens a separate connection to the backend [@rfc9110] [@aws-alb] |

## Facts worth remembering

| Fact | Value | Source |
|---|---|---|
| Ethernet header | 14 bytes: 6 destination MAC, 6 source MAC, 2 EtherType | [@linux-if-ether] |
| EtherType for IPv4 | `0x0800` | [@rfc894] |
| Largest IP datagram in an Ethernet frame | 1500 bytes | [@rfc894] |
| IPv4 header | 20 bytes minimum (IHL of 5 32-bit words) | [@rfc791] |
| TCP header | 20 bytes before options (5 32-bit words) | [@rfc9293] |
| TCP payload in a full Ethernet frame, no options | 1500 - 20 - 20 = 1460 bytes | derived |
| TTL | 8 bits; each router decrements by at least 1; at 0: drop plus ICMP Time Exceeded | [@rfc791] [@rfc1812] |
| DNS port | 53, UDP and TCP | [@rfc1035] |
| HTTPS default port | TCP 443 | [@rfc9110] |

## Common misconceptions

- **"The frame is addressed to the server's MAC."** For a remote destination the host resolves the gateway's MAC; only the IP header names the server [@rfc1122] [@rfc826].
- **"Routers change IP addresses."** A router changes the L2 header and TTL [@rfc1812]. Rewriting addresses is NAT [@rfc3022].
- **"NAT is purely L3."** NAPT rewrites the TCP or UDP port and must fix the transport checksum, because that checksum covers the IP addresses [@rfc3022].
- **"My backend sees the client's connection."** Behind an L7 proxy it sees the proxy's connection; client details arrive only inside the HTTP message [@rfc9110].
- **"Connection refused means the network is down."** A reset answering a SYN means something was reached and no listener matched [@rfc9293].
- **"A 502 is a network problem between me and the site."** A gateway generates it about its upstream; client-to-gateway worked [@rfc9110].

## Practical implications

- Read `curl` failures as layer labels: exit 6 is DNS, 7 is a failed connect, 28 is a timeout, 35 (handshake) or 60 (certificate verification) is TLS [@curl-manpage].
- `curl -w` timers (`time_namelookup`, `time_connect`, `time_appconnect`, `time_starttransfer`) are cumulative; subtract neighbours to cost each stage [@curl-manpage].
- A filter matches only what its layer sees: port rules work at L4; host or path rules need a TLS-terminating device.
- The DNS query is itself a packet, so a routing or firewall fault can present as a DNS failure.
- Procedure and tools: [Network troubleshooting method and tools](topic:troubleshooting-method).

## Terminology

| Term | Meaning |
|---|---|
| Frame / packet / segment | The unit at L2 / L3 / L4 (TCP) [@rfc1122] |
| Next hop | Where the packet goes next: the destination itself or a gateway (router) |
| ARP | Maps a next-hop IPv4 address to a MAC address on the local segment; see [Ethernet, ARP and switching](topic:ethernet-arp) |
| TTL | Hop budget in the IP header; see [IP routing and forwarding](topic:ip-routing) |
| NAPT | NAT that also translates ports; see [NAT](topic:nat) |
| Termination | Ending a TCP or TLS session at an intermediary, which then opens its own; see [Forward and reverse proxies](topic:proxies) |
