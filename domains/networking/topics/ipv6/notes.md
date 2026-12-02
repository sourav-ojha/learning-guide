---
domain: networking
topic: ipv6
type: notes
title: IPv6
updated: 2026-12-02
references:
  - id: rfc4291
    title: "RFC 4291: IP Version 6 Addressing Architecture"
    url: https://www.rfc-editor.org/rfc/rfc4291
    org: IETF
    author: R. Hinden, S. Deering
    published: 2006-02
    accessed: 2026-12-02
    section: "2.2 Text Representation of Addresses; 2.4 Address Type Identification; 2.5.1 Interface Identifiers; 2.5.6 Link-Local IPv6 Unicast Addresses; 2.7.1 Pre-Defined Multicast Addresses"
    kind: spec
  - id: rfc4861
    title: "RFC 4861: Neighbor Discovery for IP version 6 (IPv6)"
    url: https://www.rfc-editor.org/rfc/rfc4861
    org: IETF
    author: T. Narten, E. Nordmark, W. Simpson, H. Soliman
    published: 2007-09
    accessed: 2026-12-02
    section: "4 Message Formats; 4.2 Router Advertisement Message Format; 4.6.2 Prefix Information; 6.1 Message Validation; 7.2 Address Resolution"
    kind: spec
  - id: rfc4862
    title: "RFC 4862: IPv6 Stateless Address Autoconfiguration"
    url: https://www.rfc-editor.org/rfc/rfc4862
    org: IETF
    author: S. Thomson, T. Narten, T. Jinmei
    published: 2007-09
    accessed: 2026-12-02
    section: "5.4 Duplicate Address Detection; 5.5 Creation of Global Addresses"
    kind: spec
  - id: rfc8305
    title: "RFC 8305: Happy Eyeballs Version 2: Better Connectivity Using Concurrency"
    url: https://www.rfc-editor.org/rfc/rfc8305
    org: IETF
    author: D. Schinazi, T. Pauly
    published: 2017-12
    accessed: 2026-12-02
    section: "3 Hostname Resolution; 4 Sorting Addresses; 5 Connection Attempts"
    kind: spec
  - id: rfc4890
    title: "RFC 4890: Recommendations for Filtering ICMPv6 Messages in Firewalls"
    url: https://www.rfc-editor.org/rfc/rfc4890
    org: IETF
    author: E. Davies, J. Mohacsi
    published: 2007-05
    accessed: 2026-12-02
    section: "4.3 Recommendations for ICMPv6 Transit Traffic; 4.4 Recommendations for ICMPv6 Local Configuration Traffic"
    kind: spec
  - id: aws-dhcp-options
    title: "Amazon VPC User Guide: DHCP option sets in Amazon VPC"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/VPC_DHCP_Options.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
  - id: aws-how-it-works
    title: "Amazon VPC User Guide: How Amazon VPC works"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/how-it-works.html
    org: AWS
    accessed: 2026-12-02
    section: "Access the internet"
    kind: official-docs
---

## Core ideas

- 128-bit addresses, written as eight 16-bit hex groups; `::` replaces one run of zero groups, once only [@rfc4291].
- No broadcast. Multicast replaces it, and ARP is replaced by Neighbor Discovery over ICMPv6 [@rfc4291] [@rfc4861].
- Hosts normally build their own addresses: prefix from a Router Advertisement plus an interface identifier (SLAAC) [@rfc4862].
- Every interface has a link-local address and it matters operationally [@rfc4291].
- Dual-stack clients race address families (Happy Eyeballs) so a broken family is mostly masked, not absent [@rfc8305].

## Key mechanisms

- **Address types.** `::/128` unspecified, `::1/128` loopback, `FF00::/8` multicast, `FE80::/10` link-local, all else global unicast [@rfc4291].
- **Neighbor Discovery.** RS 133, RA 134, NS 135, NA 136, Redirect 137; all sent with Hop Limit 255 and discarded if it differs [@rfc4861].
- **Resolution.** NS goes to the target's solicited-node multicast address `FF02::1:FF00:0/104` plus its low 24 bits; the unicast NA answers [@rfc4291] [@rfc4861].
- **RA flags.** M: addresses via DHCPv6; O: other configuration via DHCPv6; per-prefix A flag allows SLAAC and L flag declares on-link [@rfc4861].
- **DAD.** Before use, an address is tested by an NS from `::` to its solicited-node group; default 1 transmit [@rfc4862].
- **Lifetimes.** Preferred then deprecated (kept for existing connections) then invalid [@rfc4862].

## Facts worth remembering

| Fact | Value |
|---|---|
| Interface ID | 64 bits for most unicast [@rfc4291] |
| Happy Eyeballs delays | Resolution Delay 50 ms; Connection Attempt Delay 250 ms recommended default [@rfc8305] |
| ICMPv6 never to drop in transit | Destination Unreachable, Packet Too Big, Time Exceeded code 0, Parameter Problem codes 1 and 2, plus Echo Request/Reply [@rfc4890] |
| ND to a firewall's own interface | Must not be dropped [@rfc4890] |
| AWS | Separate routes needed for IPv6; egress-only internet gateway for outbound-only [@aws-how-it-works] |
| AWS dual-stack | In a dual-stack subnet DHCPv6 gives the address only, no DNS settings; IPv6-only subnets also get DNS and domain name [@aws-dhcp-options] |

## Common misconceptions

- **"Block ICMP for security."** Blocking ND or Packet Too Big breaks IPv6 [@rfc4890].
- **"A /64 is wasteful."** SLAAC needs a 64-bit identifier on top of the prefix; prefix plus identifier must total 128 bits or the option is ignored [@rfc4862].
- **"IPv6 needs DHCPv6."** SLAAC works without it [@rfc4862].
- **"Dual-stack means IPv6 works if IPv4 does."** The two have separate routes and rules [@aws-how-it-works].

## Practical implications

- Allow ICMPv6 per RFC 4890 in security groups, firewalls and ACLs.
- Add AAAA records only when the service is reachable over IPv6; clients will try it first [@rfc8305].
- Log formats and allow-lists that parse `host:port` need bracket handling (practice, not sourced).
- Expect multiple addresses per interface (link-local plus one or more global).

## Terminology

| Term | Meaning |
|---|---|
| SLAAC | Host-built addresses from RA prefixes [@rfc4862] |
| NDP | Neighbor Discovery Protocol [@rfc4861] |
| DAD | Duplicate Address Detection [@rfc4862] |
| Solicited-node multicast | Per-address multicast group used for resolution [@rfc4291] |
