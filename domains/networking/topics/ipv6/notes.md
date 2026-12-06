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
    anchors:
      - quote: "Interface IDs are required to be 64 bits long"
        supports: "64-bit interface ID for most unicast (all except those starting with binary 000)"
      - quote: "A Solicited-Node multicast address is formed by taking the low-order 24 bits of an address"
        supports: "Solicited-node group is built from the target's low 24 bits (FF02::1:FF00:0/104 prefix)"
      - quote: "Interface IDs are required to be 64 bits long and to be constructed in Modified EUI-64 format"
        supports: "Interface ID is 64 bits for most unicast addresses"
  - id: rfc4861
    title: "RFC 4861: Neighbor Discovery for IP version 6 (IPv6)"
    url: https://www.rfc-editor.org/rfc/rfc4861
    org: IETF
    author: T. Narten, E. Nordmark, W. Simpson, H. Soliman
    published: 2007-09
    accessed: 2026-12-02
    section: "4 Message Formats; 4.2 Router Advertisement Message Format; 4.6.2 Prefix Information; 6.1 Message Validation; 7.2 Address Resolution"
    kind: spec
    anchors:
      - quote: "The IP Hop Limit field has a value of 255, i.e., the packet could not possibly have been forwarded by a router"
        supports: "ND messages are discarded if Hop Limit is not 255"
      - quote: "Neighbor Solicitation messages are multicast to the solicited-node multicast address of the target address."
        supports: "NS goes to the target's solicited-node multicast address"
      - quote: "The target returns its link-layer address in a unicast Neighbor Advertisement"
        supports: "The unicast NA answers the NS"
      - quote: "If the IP source address is the unspecified address, the IP destination address is a solicited-node multicast address."
        supports: "A DAD NS has source :: and goes to the tentative address's solicited-node group"
  - id: rfc4862
    title: "RFC 4862: IPv6 Stateless Address Autoconfiguration"
    url: https://www.rfc-editor.org/rfc/rfc4862
    org: IETF
    author: S. Thomson, T. Narten, T. Jinmei
    published: 2007-09
    accessed: 2026-12-02
    section: "5.4 Duplicate Address Detection; 5.5 Creation of Global Addresses"
    kind: spec
    anchors:
      - quote: "Default: 1, but may be overridden by a link-type specific value"
        supports: "DAD default is 1 transmit (DupAddrDetectTransmits), overridable per link type"
      - quote: "the Prefix Information option MUST be ignored"
        supports: "prefix length plus interface ID length not equal to 128 means the option is ignored"
      - quote: "Default: 1, but may be overridden by a link-type specific value"
        supports: "DupAddrDetectTransmits (DAD transmits) defaults to 1"
      - quote: "Default: 1, but may be overridden by a link-type specific value"
        supports: "DAD default 1 transmit"
      - quote: "The number of consecutive Neighbor Solicitation messages sent while performing Duplicate Address Detection on a tentative address."
        supports: "DAD: before use, an address is tested by Neighbor Solicitation (NS) transmissions; default 1 transmit"
  - id: rfc8305
    title: "RFC 8305: Happy Eyeballs Version 2: Better Connectivity Using Concurrency"
    url: https://www.rfc-editor.org/rfc/rfc8305
    org: IETF
    author: D. Schinazi, T. Pauly
    published: 2017-12
    accessed: 2026-12-02
    section: "3 Hostname Resolution; 4 Sorting Addresses; 5 Connection Attempts"
    kind: spec
    anchors:
      - quote: "The recommended value for the Resolution Delay is 50 milliseconds"
        supports: "Resolution Delay 50 ms recommended"
      - quote: "One recommended value for a default delay is 250 milliseconds"
        supports: "Connection Attempt Delay 250 ms recommended default"
      - quote: "The time to wait between connection attempts in the absence of RTT data. Recommended to be 250 milliseconds."
        supports: "Connection Attempt Delay (default configuration value) recommended to be 250 ms"
  - id: rfc4890
    title: "RFC 4890: Recommendations for Filtering ICMPv6 Messages in Firewalls"
    url: https://www.rfc-editor.org/rfc/rfc4890
    org: IETF
    author: E. Davies, J. Mohacsi
    published: 2007-05
    accessed: 2026-12-02
    section: "4.3 Recommendations for ICMPv6 Transit Traffic; 4.4 Recommendations for ICMPv6 Local Configuration Traffic"
    kind: spec
    anchors:
      - quote: "Packet Too Big (Type 2) o Time Exceeded (Type 3) - Code 0 only o Parameter Problem (Type 4) - Codes 1 and 2 only"
        supports: "transit must-not-drop error types: Packet Too Big, Time Exceeded code 0, Parameter Problem codes 1 and 2"
      - quote: "Destination Unreachable (Type 1) - All codes o Packet Too Big (Type 2)"
        supports: "transit must-not-drop list starts with Destination Unreachable (all codes)"
      - quote: "Connectivity checking messages: o Echo Request (Type 128) o Echo Response (Type 129)"
        supports: "Echo Request and Echo Reply (RFC 4890 calls Type 129 'Echo Response') are on the must-not-drop list"
      - quote: "These messages must not be dropped if the node is to successfully participate in an IPv6 network"
        supports: "ND to a firewall's own interface must not be dropped"
  - id: aws-dhcp-options
    title: "Amazon VPC User Guide: DHCP option sets in Amazon VPC"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/VPC_DHCP_Options.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "can only retrieve its IPv6 address from the IPv6 DHCP server"
        supports: "dual-stack subnet: DHCPv6 gives address only, no DNS"
      - quote: "can retrieve additional networking configuration information, such as DNS server names and domain names"
        supports: "IPv6-only subnets also get DNS server names and domain names via DHCPv6"
  - id: aws-how-it-works
    title: "Amazon VPC User Guide: How Amazon VPC works"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/how-it-works.html
    org: AWS
    accessed: 2026-12-02
    section: "Access the internet"
    kind: official-docs
    anchors:
      - quote: "your route tables must include separate routes for IPv6 traffic"
        supports: "separate routes for IPv6"
      - quote: "using an egress-only internet gateway"
        supports: "egress-only internet gateway for outbound-only IPv6"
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
- **Lifetimes.** Preferred then deprecated (use discouraged but not forbidden; still delivered) then invalid [@rfc4862].

## Facts worth remembering

| Fact | Value |
|---|---|
| Interface ID | 64 bits for most unicast [@rfc4291] |
| Happy Eyeballs delays | Resolution Delay 50 ms; Connection Attempt Delay 250 ms recommended default [@rfc8305] |
| ICMPv6 that must not be dropped in transit (RFC 4890, Informational) | Destination Unreachable, Packet Too Big, Time Exceeded code 0, Parameter Problem codes 1 and 2, plus Echo Request/Reply [@rfc4890] |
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
