---
domain: networking
topic: packet-journey
type: guide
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
    section: "1.1.3 Internet Protocol Suite; 1.3.3 Terminology; 2.3.2 ARP; 3.2.1.7 Time-to-Live; 3.3.1 Routing Outbound Datagrams"
    kind: spec
    anchors:
      - quote: "IP datagrams may arrive at the destination host damaged, duplicated, out of order, or not at all"
        supports: "IP is best effort: datagrams may be damaged, duplicated, reordered or lost"
      - quote: "some ARP-cache invalidation mechanism is now required for hosts"
        supports: "hosts must have some mechanism to invalidate stale ARP entries"
      - quote: "and terminate Internet routing loops"
        supports: "ending routing loops is a job of TTL"
      - quote: "If the destination is on a connected network, the datagram is sent directly to the destination host; otherwise, it has to be routed to a gateway on a connected network"
        supports: "same network sent directly, otherwise to a gateway"
      - quote: "The Internet suite does not further subdivide the application layer"
        supports: "L5 and L6 are missing: the Internet suite does not subdivide the application layer"
  - id: rfc791
    title: "RFC 791: Internet Protocol"
    url: https://www.rfc-editor.org/rfc/rfc791
    org: IETF
    published: 1981-09
    accessed: 2026-11-30
    section: "3.1 Internet Header Format"
    kind: spec
    anchors:
      - quote: "Note that the minimum value for a correct header is 5"
        supports: "IPv4 header is at least five 32-bit words (IHL minimum 5)"
      - quote: "The internet header checksum is recomputed if the internet header is changed. For example, a reduction of the time to live"
        supports: "IP header checksum is recomputed when TTL is reduced"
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
    section: "1 Introduction; 5.2.1.2 Unicast; 5.3.1 Time to Live (TTL)"
    kind: spec
    anchors:
      - quote: "MUST decrement the TTL by at least one, even if the elapsed time was much less than a second"
        supports: "Router decrements TTL by at least one"
      - quote: "router MUST send an ICMP Time Exceeded message, Code 0"
        supports: "TTL expiry produces ICMP Time Exceeded"
  - id: rfc3022
    title: "RFC 3022: Traditional IP Network Address Translator (Traditional NAT)"
    url: https://www.rfc-editor.org/rfc/rfc3022
    org: IETF
    author: P. Srisuresh, K. Egevang
    published: 2001-01
    accessed: 2026-11-30
    section: "2.2 Overview of NAPT; 3.2 Address lookup and translation; 4.1 IP, TCP, UDP and ICMP Header Manipulations"
    kind: spec
    anchors:
      - quote: "modifications must include update of checksum in the TCP/UDP headers"
        supports: "NAT must fix the TCP/UDP checksum"
      - quote: "TCP/UDP checksum also covers a pseudo header which contains the source and destination IP addresses"
        supports: "TCP checksum covers IP addresses via pseudo-header, so NAT must fix it"
      - quote: "source IP address for outbound packets and destination IP address for inbound packets"
        supports: "NAT rewrites source address outbound and destination address inbound"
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
      - quote: "The checksum also covers a pseudo-header ( Figure 2 ) conceptually prefixed to the TCP header"
        supports: "TCP checksum covers a pseudo-header"
      - quote: "Source Address: the IPv4 source address in network byte order"
        supports: "The IPv4 pseudo-header contains the source address (and destination address)"
      - quote: "Destination Address: the IPv4 destination address in network byte order"
        supports: "The IPv4 pseudo-header contains the destination address"
  - id: rfc1034
    title: "RFC 1034: Domain Names - Concepts and Facilities"
    url: https://www.rfc-editor.org/rfc/rfc1034
    org: IETF
    author: P. Mockapetris
    published: 1987-11
    accessed: 2026-11-30
    section: "4.3.1 Queries and responses; 5.3.1 Stub resolvers"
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
    anchors:
      - quote: "on UDP port 53 (decimal)"
        supports: "DNS queries normally over UDP port 53"
  - id: rfc8446
    title: "RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3"
    url: https://www.rfc-editor.org/rfc/rfc8446
    org: IETF
    author: E. Rescorla
    published: 2018-08
    accessed: 2026-11-30
    section: "1.2 Major Differences from TLS 1.2; 2 Protocol Overview"
    kind: spec
    anchors:
      - quote: "All handshake messages after the ServerHello are now encrypted"
        supports: "TLS 1.3 encrypts all handshake messages after ServerHello"
      - quote: "validated the Finished message from its peer, it may begin to send and receive Application Data over the connection"
        supports: "Application data may flow once Finished has been sent and the peer's Finished validated"
  - id: rfc6066
    title: "RFC 6066: Transport Layer Security (TLS) Extensions: Extension Definitions"
    url: https://www.rfc-editor.org/rfc/rfc6066
    org: IETF
    author: D. Eastlake 3rd
    published: 2011-01
    accessed: 2026-11-30
    section: "3 Server Name Indication"
    kind: spec
  - id: rfc7301
    title: "RFC 7301: Transport Layer Security (TLS) Application-Layer Protocol Negotiation Extension"
    url: https://www.rfc-editor.org/rfc/rfc7301
    org: IETF
    author: S. Friedl, A. Popov, A. Langley, E. Stephan
    published: 2014-07
    accessed: 2026-11-30
    section: "1 Introduction"
    kind: spec
    anchors:
      - quote: "It is desirable to accomplish this negotiation without adding network round-trips between the client and the server"
        supports: "ALPN negotiates protocol with no extra round trip"
  - id: rfc9110
    title: "RFC 9110: HTTP Semantics"
    url: https://www.rfc-editor.org/rfc/rfc9110
    org: IETF
    author: R. Fielding (Ed.), M. Nottingham (Ed.), J. Reschke (Ed.)
    published: 2022-06
    accessed: 2026-11-30
    section: "3.7 Intermediaries; 4.2.2 https URI Scheme; 7.2 Host and :authority; 15.6.3 502 Bad Gateway"
    kind: spec
    anchors:
      - quote: "TCP port 443 (the reserved port for HTTP over TLS) is the default"
        supports: "https defaults to TCP port 443"
      - quote: "did not receive a timely response from an upstream server"
        supports: "504 means no timely upstream response"
  - id: linux-if-ether
    title: "Linux kernel source: include/uapi/linux/if_ether.h"
    url: https://git.kernel.org/pub/scm/linux/kernel/git/torvalds/linux.git/plain/include/uapi/linux/if_ether.h
    org: The Linux Kernel
    accessed: 2026-11-30
    section: "ETH_ALEN, ETH_HLEN, ETH_DATA_LEN, struct ethhdr"
    kind: other
  - id: linux-bridge
    title: "Ethernet Bridging"
    url: https://docs.kernel.org/networking/bridge.html
    org: The Linux Kernel
    accessed: 2026-11-30
    section: "Introduction; IFLA_BR_AGEING_TIME; IFLA_BRPORT_LEARNING; IFLA_BRPORT_UNICAST_FLOOD"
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
    anchors:
      - quote: "functions at the application layer, the seventh layer of the Open Systems Interconnection (OSI) model"
        supports: "ALB is L7"
  - id: aws-nlb
    title: "What is a Network Load Balancer?"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/network/introduction.html
    org: Amazon Web Services
    accessed: 2026-11-30
    section: "Network Load Balancer overview"
    kind: official-docs
    anchors:
      - quote: "functions at the fourth layer of the Open Systems Interconnection (OSI) model"
        supports: "NLB is L4"
  - id: curl-manpage
    title: "curl.1 the man page"
    url: https://curl.se/docs/manpage.html
    org: curl project
    accessed: 2026-11-30
    section: "-w, --write-out; --connect-timeout; EXIT CODES"
    kind: official-docs
    anchors:
      - quote: "28 Operation timeout"
        supports: "curl exit code 28 is a timeout"
      - quote: "35 SSL connect error"
        supports: "curl exit code 35 is TLS handshake failure"
  - id: man-ip-route
    title: "ip-route(8) - Linux manual page"
    url: https://man7.org/linux/man-pages/man8/ip-route.8.html
    org: man7.org (iproute2)
    accessed: 2026-11-30
    section: "ip route get"
    kind: official-docs
  - id: man-ip-neighbour
    title: "ip-neighbour(8) - Linux manual page"
    url: https://man7.org/linux/man-pages/man8/ip-neighbour.8.html
    org: man7.org (iproute2)
    accessed: 2026-11-30
    section: "STATE"
    kind: official-docs
  - id: tcpdump-man
    title: "tcpdump(1) man page"
    url: https://www.tcpdump.org/manpages/tcpdump.1.html
    org: The Tcpdump Group
    accessed: 2026-11-30
    section: "-e"
    kind: official-docs
    anchors:
      - quote: "Print the link-level header on each dump line"
        supports: "tcpdump -e prints MAC addresses"
---

## Why it matters

A request that "just hangs" failed at one specific step: a name that did not resolve, a SYN nobody answered, a rejected TLS handshake, a proxy that could not reach its upstream. The layer model tells you which step, and so which config file or security group to look at. It also explains why a security group can filter on port but not URL path, why your service logs the load balancer's address, and why a 502 means client-to-proxy is fine. Below: one `curl https://example.com/` to its first response byte.

## The 80/20

- A request is a fixed sequence: DNS, route decision, ARP, TCP, TLS, HTTP. Each stage depends on all earlier ones, so the last stage that worked names the layer to debug.
- Each layer wraps the one above in its own header. The frame's MAC addresses change at every router; IP addresses survive until a NAT or proxy; TCP and TLS sessions end at the first device that terminates them.
- Devices read to a fixed depth: a switch the MAC, a router the IP, NAT and L4 balancers the IP and ports, an L7 proxy the whole request. A filter can only match what its layer sees.
- Behind an L7 proxy the backend sees the proxy's connection, not the client's.
- Failure signatures separate the layers: a refusal (RST) means the host answered; a timeout means silence; a 502 or 504 means the client-to-proxy path worked.
- `curl -v` plus `curl -w` timers locate the failing stage in one command.

Defer: header byte layouts, OSI layers 5 and 6, and the per-device internals (they have their own topics).

## How it works

### The layers and the numbers engineers say

The Internet suite has four layers: link, internet, transport, application [@rfc1122]. Speech uses OSI numbers instead; OSI's bottom four are physical, data link, network, transport [@ms-osi]. AWS describes an Application Load Balancer as working at "the seventh layer" and a Network Load Balancer at the fourth [@aws-alb] [@aws-nlb].

| Number | OSI name | Unit | Addressed by | You meet it as |
|---|---|---|---|---|
| L2 | Data link | frame | MAC address | Ethernet, ARP, switches |
| L3 | Network | IP datagram | IP address | routers, TTL |
| L4 | Transport | TCP segment, UDP datagram | port | TCP, UDP, NLB, NAT |
| L7 | Application | message | name, URL | DNS, HTTP, ALB, proxies |

Unit names follow RFC 1122 [@rfc1122]. L5 and L6 are missing on purpose: the Internet suite does not subdivide the application layer [@rfc1122]. TLS has no clean number: it runs over TCP and under HTTP [@rfc9110].

IP is best effort: datagrams may be damaged, duplicated, reordered or lost; TCP adds reliability and ordering end to end [@rfc1122].

### Encapsulation

Each layer prepends its header and treats what is above as opaque payload: TLS records carrying HTTP inside a TCP segment inside an IP datagram inside a link-layer frame [@rfc1122].

Sizes: the IPv4 header is at least five 32-bit words [@rfc791], the TCP header a whole number of them [@rfc9293] (20 bytes: inference); Linux defines the Ethernet header as 14 bytes (two 6-byte addresses plus a 2-byte type) and the payload limit as 1500 [@linux-if-ether], matching RFC 894's 1500-byte maximum datagram [@rfc894]. That leaves 1500 - 20 - 20 = 1460 bytes of data per full packet without options; paths that cannot carry 1500 are in [ICMP, MTU and fragmentation](topic:icmp-mtu).

The receiver reverses this; each header says who gets the payload next: EtherType `0x0800` means "hand this to IP" [@rfc894], the IP Protocol field names the transport [@rfc791], the TCP destination port selects the listening application [@rfc9293], and the HTTP `Host` field (or `:authority`) selects the site on a server that hosts many [@rfc9110].

### Step 1: name to address (DNS)

`https` with no explicit port means TCP port 443 [@rfc9110]. For the IP address, the OS stub resolver asks a configured recursive resolver and waits for a final answer, not a referral [@rfc1034]. Queries normally go over UDP port 53 [@rfc1035].

That query is itself a packet making steps 2 to 5 toward the resolver, so a DNS failure can be a network failure in disguise. See [DNS resolution](topic:dns).

### Step 2: local or remote (the route decision)

With a destination address in hand, the IP layer picks a next hop. If the destination is in the same network as one of the host's own addresses (by mask), it is sent directly; otherwise to a gateway [@rfc1122]. For a public address the answer is almost always the default gateway. See [IP addressing and subnetting](topic:ip-addressing) and [IP routing and forwarding](topic:ip-routing).

### Step 3: next hop to MAC address (ARP)

Ethernet delivers to MAC addresses, so the host looks up the next hop in its ARP table; on a miss it broadcasts a request and the owner of that IP replies with its MAC [@rfc826]. Entries are cached, and hosts must have some mechanism to invalidate stale ones [@rfc1122].

For a remote destination the host resolves the MAC of the **gateway**: the frame goes to the gateway while the packet inside names the server's IP. See [Ethernet, ARP and switching](topic:ethernet-arp).

### Step 4: open a connection (TCP)

SYN, SYN+ACK, ACK to port 443: the three-way handshake [@rfc9293] costs one round trip before data can flow. See [TCP](topic:tcp).

### Step 5: across the path, who reads and rewrites what

Every device on the path looks at a different depth of the same packet: a switch at the MAC, a router at the IP, NAT and L4 balancers at IPs and ports, an L7 proxy at the whole request.

**Switch.** A bridge forwards frames by destination MAC; it learns which port each MAC lives on from source addresses, ages entries out, and floods frames for unlearned destinations [@linux-bridge].

**Router.** A router replaces the link-layer header and decrements TTL by at least one [@rfc1812]; because TTL is covered by the IP header checksum, the checksum is recomputed at each hop [@rfc791]. At TTL zero it discards the packet and sends ICMP Time Exceeded to the source, which `traceroute` relies on [@rfc1812]. IP addresses survive a plain router; MAC addresses never do.

**NAT.** A NAPT device (home router, cloud NAT gateway) breaks end-to-end addressing on purpose. Outbound, it replaces the private source address and port with its own public address and an assigned port, and reverses this for replies [@rfc3022]. The TCP checksum covers a pseudo-header with the IP addresses [@rfc9293], so the NAT must fix it too [@rfc3022]. Its per-connection state is where idle timeouts and port exhaustion come from; see [NAT](topic:nat).

**L4 load balancer.** It picks a target per connection from transport-level information and forwards without interpreting the traffic [@aws-nlb].

**L7 proxy or load balancer.** A reverse proxy acts as the origin server toward the client and forwards requests over separate connections, one per link in a chain [@rfc9110]. An ALB with an HTTPS listener terminates the client's connection and decrypts the request before choosing a target [@aws-alb]. The client's TCP and TLS sessions end at the proxy. See [Forward and reverse proxies](topic:proxies).

The same request at three points (example addresses, initial TTL 64):

```
capture point          src MAC -> dst MAC     src IP:port -> dst IP:port  TTL
---------------------  ---------------------  --------------------------  ---
client NIC             client  -> gateway     10.0.1.23:51514             64
                                                -> 198.51.100.10:443
after NAT gateway      nat     -> isp-router  203.0.113.7:20311           63
(one router hop)                                -> 198.51.100.10:443
backend, behind an     proxy   -> backend     10.2.0.8:38022              (new
L7 proxy                                        -> 10.2.0.15:8080         conn)
```

The backend learns about the client only from what the proxy put in the HTTP message.

### Step 6: authenticate and encrypt (TLS)

On the established TCP connection the client sends a ClientHello. It carries the server name wanted (SNI) so a multi-site server can pick the certificate [@rfc6066], and the application protocols offered (ALPN), one of which the server picks with no extra round trip [@rfc7301]. In TLS 1.3 all handshake messages after ServerHello are encrypted, and once the client has sent its Finished and validated the server's it may send application data, one round trip after the ClientHello [@rfc8446].

Once TLS is up, only an endpoint that terminates it sees the HTTP request; everything else still sees L2 to L4. See [TLS](topic:tls).

### Step 7: the request and the first byte (HTTP)

Inside the TLS session, curl sends `GET /` with the target host in `Host` or `:authority` [@rfc9110]. The server or its proxy answers with a status line and headers: the first byte. See [HTTP semantics](topic:http).

Round trips for a cold request: DNS (resolver cache hit), TCP, TLS 1.3, then the HTTP exchange.

## Practical examples

### See the stages as timings

`curl -w` prints cumulative timers from the start of the transfer: `time_namelookup` (name resolved), `time_connect` (TCP connected), `time_appconnect` (TLS handshake done), `time_starttransfer` (first response byte) [@curl-manpage].

```
$ curl -sS -o /dev/null -w 'dns=%{time_namelookup} tcp=%{time_connect} \
tls=%{time_appconnect} ttfb=%{time_starttransfer}\n' https://example.com/
dns=0.009552 tcp=0.013887 tls=0.023690 ttfb=0.032966
```

Output from a run on 2026-11-30. Subtract neighbours to cost each stage: here TCP took about 4 ms (13.9 - 9.6) and TLS about 10 ms. See [Network troubleshooting method and tools](topic:troubleshooting-method). `curl -v` prints one line per stage (resolved, Trying, Connected, TLS handshake, `> GET /`, `< HTTP/2 200`); the last line that printed is the last layer that worked.

### See the host's own decisions (Linux)

`ip route get` asks the kernel which route it would use for one destination [@man-ip-route]. Illustrative shape, example addresses:

```
$ ip route get 104.20.23.154
104.20.23.154 via 10.0.1.1 dev eth0 src 10.0.1.23 uid 1000
    cache
```

`via` is the next hop from step 2. Check it resolved at L2:

```
$ ip neigh show 10.0.1.1
10.0.1.1 dev eth0 lladdr 02:00:5e:10:00:01 REACHABLE
```

`REACHABLE` and `STALE` are usable; `INCOMPLETE` means resolution has not yet succeeded, `FAILED` that probing gave up [@man-ip-neighbour].

To watch headers change, capture with `tcpdump -e -n`: `-e` prints MAC addresses next to the IPs and ports [@tcpdump-man]. Capturing on both sides of a router or NAT shows the rewrites; see [Packet capture and analysis](topic:packet-analysis).

## Failure modes

| Symptom | Failed at | What it proves | Confirm with |
|---|---|---|---|
| `curl: (6) Could not resolve host` [@curl-manpage] | DNS | Nothing about the server path | `dig`; path to the resolver |
| Neighbour entry `FAILED` or `INCOMPLETE` for the gateway [@man-ip-neighbour] | L2 | Next hop not answering ARP | `ip neigh show` |
| Connect stalls, then `curl: (28)` timeout [@curl-manpage] | L3 or L4, silently | No SYN+ACK, no reset: dropped (no route, or a filter) | `ip route get`; capture unanswered SYNs |
| `curl: (7) Failed to connect`, immediately, "connection refused" [@curl-manpage] | L4 | Host reachable at L3: TCP resets a SYN that matches no connection [@rfc9293] | Is a process listening on that port and address? |
| ICMP Time Exceeded, traceroute repeating hops | L3 | TTL ran out in transit [@rfc1812]; ending routing loops is a job of TTL [@rfc1122] | `traceroute` |
| `curl: (35) SSL connect error` [@curl-manpage] | TLS | DNS, routing and TCP all worked | `curl -v`, see [TLS](topic:tls) |
| HTTP 502 or 504 | Behind the proxy | Client-to-proxy is healthy; a gateway got an invalid or no timely upstream response [@rfc9110] | Proxy logs, target health ([proxies](topic:proxies)) |

Cautions: a refusal can come from a middlebox, so it proves something at L4 answered, not which box; a timeout does not say whether the request or the reply was lost.

## Trade-offs

**L4 or L7 at the front door.** An L7 balancer can route on host and path because it terminates the connection and reads the request [@aws-alb], but it owns certificates, adds a second TCP/TLS endpoint with its own timeouts, and hides the client address at L3. An L4 balancer does none of that and cannot decide on anything in HTTP [@aws-nlb]. See [Load balancing](topic:load-balancing).

**Where TLS ends.** Every hop that terminates TLS can read and modify requests, which enables caching, routing and WAF rules and is also the set of hops you must trust. Passthrough gives up both.

**Top-down or bottom-up debugging.** `curl -v` first is fast; go bottom-up (link, ARP, route) when a timeout is ambiguous between DNS transport, routing and a filter.

**How literally to take the model.** The layers are a vocabulary, not an enforcement mechanism. NAT is nominally IP-layer yet rewrites TCP ports [@rfc3022]. Use the numbers for what a device inspects; check its documentation for what it changes.

## Troubleshooting

1. **Run `curl -v --connect-timeout 5 https://host/`**; note the last stage that completed. `--connect-timeout` bounds the connection phase [@curl-manpage]. Exit codes: 6 is DNS, 7 is a failed connect, 28 is a timeout, 35 (handshake) or 60 (certificate verification) is TLS [@curl-manpage].
2. **Failed before "Trying ..."**: DNS. Query with `dig`; if the resolver is unreachable, treat it as a path problem and continue at step 4.
3. **"Trying ..." then nothing**: SYNs unanswered, go to step 4. **Immediate refusal**: the path works; check the listener's port and bind address.
4. **Host's own view.** `ip route get <ip>` for next hop and source address [@man-ip-route]; `ip neigh show <next-hop>` for L2 [@man-ip-neighbour].
5. **Local view fine, still no SYN+ACK**: something on the path drops the packet or reply (firewall rules, route tables on both sides, NAT). Test from a second vantage point in the target's subnet; if it works there, the fault is between the two.
6. **TCP connects, TLS fails**: compare the requested name with the certificate; continue in [TLS](topic:tls).
7. **You get an HTTP status**: identify which hop generated it (proxy or application) before reading application logs; 502 or 504 is a proxy reporting on its upstream [@rfc9110].

## Related topics

- [IP addressing and subnetting](topic:ip-addressing): the local-or-remote mask comparison.
- [Ethernet, ARP and switching](topic:ethernet-arp): step 3 and switches.
- [IP routing and forwarding](topic:ip-routing): next-hop choice.
- [NAT](topic:nat): the per-connection rewrite state.
- [DNS resolution](topic:dns), [UDP](topic:udp), [TCP](topic:tcp), [TLS](topic:tls), [HTTP semantics](topic:http): steps 1, 4, 6 and 7 in full.
- [Forward and reverse proxies](topic:proxies): what termination changes; 502, 503, 504.
- [ICMP, MTU and fragmentation](topic:icmp-mtu): size limits, `ping`, `traceroute`.
- [Network troubleshooting method and tools](topic:troubleshooting-method): the full procedure.

Defer: OSI session and presentation layers, and the kernel-level packet path ([The Linux network stack](topic:linux-network-stack)).
