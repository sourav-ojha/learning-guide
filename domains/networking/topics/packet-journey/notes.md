---
domain: networking
topic: packet-journey
type: notes
title: Layered models and the journey of a packet
updated: 2026-12-02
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
    anchors:
      - quote: "internet header consists of five 32 bit words"
        supports: "IPv4 header is five 32-bit words (20 bytes) without options"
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
    anchors:
      - quote: "thus the maximum length of an IP datagram sent over an Ethernet is 1500 octets"
        supports: "Max IP datagram on Ethernet is 1500 bytes"
      - quote: "The type field of the Ethernet frame must contain the value hexadecimal 0800"
        supports: "EtherType 0x0800 means IPv4"
  - id: rfc1812
    title: "RFC 1812: Requirements for IP Version 4 Routers"
    url: https://www.rfc-editor.org/rfc/rfc1812
    org: IETF
    author: F. Baker (Ed.)
    published: 1995-06
    accessed: 2026-11-30
    section: "1 Introduction; 5.3.1 Time to Live (TTL)"
    kind: spec
    anchors:
      - quote: "The forwarder decrements (by at least one) and checks the packet's TTL"
        supports: "router decrements TTL by at least one"
      - quote: "the packet MUST be discarded, and if the destination is not a multicast address the router MUST send an ICMP Time Exceeded message"
        supports: "at TTL zero drop plus ICMP Time Exceeded"
  - id: rfc3022
    title: "RFC 3022: Traditional IP Network Address Translator (Traditional NAT)"
    url: https://www.rfc-editor.org/rfc/rfc3022
    org: IETF
    author: P. Srisuresh, K. Egevang
    published: 2001-01
    accessed: 2026-11-30
    section: "2.2 Overview of NAPT; 4.1 IP, TCP, UDP and ICMP Header Manipulations"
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
    anchors:
      - quote: "The \"three-way handshake\" is the procedure used to establish a connection"
        supports: "SYN, SYN+ACK, ACK is the three-way handshake"
      - quote: "An incoming segment not containing a RST causes a RST to be sent in response"
        supports: "reset answers a segment arriving with no connection (CLOSED state)"
      - quote: "The number of 32-bit words in the TCP header. This indicates where the data begins"
        supports: "TCP header length is counted in 32-bit words (Data Offset)"
  - id: rfc1035
    title: "RFC 1035: Domain Names - Implementation and Specification"
    url: https://www.rfc-editor.org/rfc/rfc1035
    org: IETF
    author: P. Mockapetris
    published: 1987-11
    accessed: 2026-11-30
    section: "4.2 Transport"
    kind: spec
    anchors:
      - quote: "The Internet supports name server access using TCP [ RFC-793 ] on server port 53 (decimal)"
        supports: "DNS port 53 over TCP"
      - quote: "datagram access using UDP [ RFC-768 ] on UDP port 53 (decimal)"
        supports: "DNS port 53 over UDP"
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
    anchors:
      - quote: "TCP port 443 (the reserved port for HTTP over TLS) is the default"
        supports: "HTTPS default port is TCP 443"
      - quote: "received an invalid response from an inbound server it accessed while attempting to fulfill the request"
        supports: "502 means invalid upstream response"
      - quote: "did not receive a timely response from an upstream server it needed to access"
        supports: "504 means no timely upstream response"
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
    anchors:
      - quote: "6 Could not resolve host"
        supports: "curl exit code 6 is DNS"
      - quote: "7 Failed to connect to host"
        supports: "curl exit code 7 is failed connect"
---

## Core ideas

- **Four layers, OSI numbers.** The Internet suite has link, internet, transport and application layers [@rfc1122]; engineers say L2, L3, L4 [@ms-osi] and L7 [@aws-alb].
- **Encapsulation.** Each layer prepends a header: HTTP in TLS in TCP in IP in Ethernet [@rfc1122].
- **Each device reads to a fixed depth:** switch L2, router L3, NAT and L4 balancer L3 and L4, L7 proxy everything.
- **Address lifetimes.** MACs change at every router; IPs survive until a NAT or proxy; TCP/TLS sessions end at the first terminating device.
- **Ordered stages.** DNS, route, ARP, TCP, TLS, HTTP; the first failing stage names the layer.

## Key mechanisms

| # | Step | Protocol | Result |
|---|---|---|---|
| 1 | Resolve the name | DNS, normally UDP port 53 [@rfc1035] | an IP address ([DNS](topic:dns)) |
| 2 | Local or remote? | compare destination with own address under the mask [@rfc1122] | next hop: destination or gateway |
| 3 | Next hop's MAC | ARP broadcast, unicast reply [@rfc826] | frame to the gateway's MAC |
| 4 | Connect | TCP SYN, SYN+ACK, ACK [@rfc9293] | connection after 1 round trip ([TCP](topic:tcp)) |
| 5 | Secure | TLS 1.3, handshake messages encrypted after ServerHello [@rfc8446] | keys after 1 more round trip ([TLS](topic:tls)) |
| 6 | Request | HTTP `GET /` to port 443 by default [@rfc9110] | first response byte ([HTTP](topic:http)) |

Devices: a switch decides on destination MAC [@linux-bridge]; a router replaces the L2 header and decrements TTL [@rfc1812], so the IP checksum is recomputed [@rfc791]; NAPT rewrites source IP and port plus checksums [@rfc3022]; an L4 balancer picks a target per connection from IPs and ports [@aws-nlb]; an L7 proxy terminates TCP and TLS and opens a separate backend connection [@rfc9110] [@aws-alb].

## Facts worth remembering

| Fact | Value | Source |
|---|---|---|
| Ethernet header | 14 bytes | [@linux-if-ether] |
| EtherType for IPv4 | `0x0800` | [@rfc894] |
| Max IP datagram on Ethernet | 1500 bytes | [@rfc894] |
| IPv4 header | 20 bytes minimum (IHL of 5 32-bit words) | [@rfc791] |
| TCP header | whole 32-bit words; 20 bytes without options (inference) | [@rfc9293] |
| TCP payload in a full frame, no options | 1460 bytes (1500 - 20 - 20) | derived |
| TTL | decremented by at least 1 per router; at 0 drop plus ICMP Time Exceeded | [@rfc791] [@rfc1812] |
| DNS port | 53, UDP and TCP | [@rfc1035] |
| HTTPS default port | TCP 443 | [@rfc9110] |

## Common misconceptions

- **"The frame is addressed to the server's MAC."** The host resolves the gateway's MAC; only the IP header names the server [@rfc1122] [@rfc826].
- **"Routers change IP addresses."** They change the L2 header and TTL [@rfc1812]; NAT rewrites addresses [@rfc3022].
- **"My backend sees the client's connection."** Behind an L7 proxy it sees the proxy's; client details arrive only in the HTTP message [@rfc9110].
- **"Refused means the network is down."** A reset answering a SYN means a host was reached with no listener [@rfc9293].
- **"A 502 is a network problem to the site."** A gateway generates it about its upstream [@rfc9110].

## Practical implications

- `curl` exit codes: 6 DNS, 7 failed connect, 28 timeout, 35 or 60 TLS [@curl-manpage].
- `curl -w` timers (`time_namelookup`, `time_connect`, `time_appconnect`, `time_starttransfer`) are cumulative; subtract neighbours [@curl-manpage].
- Port rules work at L4; host or path rules need a TLS-terminating device.
- Procedure: [troubleshooting method](topic:troubleshooting-method).

## Terminology

| Term | Meaning |
|---|---|
| Frame / packet / segment | The unit at L2 / L3 / L4 (TCP) [@rfc1122] |
| Next hop | Where the packet goes next: the destination itself or a gateway (router) |
| ARP | Maps a next-hop IPv4 address to a MAC address on the local segment; see [Ethernet, ARP and switching](topic:ethernet-arp) |
| TTL | Hop budget in the IP header; see [IP routing and forwarding](topic:ip-routing) |
| NAPT | NAT that also translates ports; see [NAT](topic:nat) |
| Termination | Ending a TCP or TLS session at an intermediary, which then opens its own; see [Forward and reverse proxies](topic:proxies) |
