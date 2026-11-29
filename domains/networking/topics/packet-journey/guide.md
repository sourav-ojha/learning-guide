---
domain: networking
topic: packet-journey
type: guide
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
    section: "1.1.3 Internet Protocol Suite; 1.3.3 Terminology; 2.3.2 ARP; 3.2.1.7 Time-to-Live; 3.3.1 Routing Outbound Datagrams"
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
    section: "1 Introduction; 5.2.1.2 Unicast; 5.3.1 Time to Live (TTL)"
    kind: spec
  - id: rfc3022
    title: "RFC 3022: Traditional IP Network Address Translator (Traditional NAT)"
    url: https://www.rfc-editor.org/rfc/rfc3022
    org: IETF
    author: P. Srisuresh, K. Egevang
    published: 2001-01
    accessed: 2026-11-30
    section: "2.2 Overview of NAPT; 3.2 Address lookup and translation; 4.1 Header Manipulations"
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
  - id: rfc8446
    title: "RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3"
    url: https://www.rfc-editor.org/rfc/rfc8446
    org: IETF
    author: E. Rescorla
    published: 2018-08
    accessed: 2026-11-30
    section: "1.2 Major Differences from TLS 1.2; 2 Protocol Overview"
    kind: spec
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
  - id: rfc9110
    title: "RFC 9110: HTTP Semantics"
    url: https://www.rfc-editor.org/rfc/rfc9110
    org: IETF
    author: R. Fielding (Ed.), M. Nottingham (Ed.), J. Reschke (Ed.)
    published: 2022-06
    accessed: 2026-11-30
    section: "3.7 Intermediaries; 4.2.2 https URI Scheme; 7.2 Host and :authority; 15.6.3 502 Bad Gateway"
    kind: spec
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
    section: "-w, --write-out; --connect-timeout; EXIT CODES"
    kind: official-docs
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
---

## Why it matters

A request that "just hangs" has failed at one specific step: a name that did not resolve, a SYN nobody answered, a TLS handshake that was rejected, or a proxy that could not reach its upstream. The layer model is the index that tells you which step, and therefore which team, config file or security group to look at. It also explains what each box on the path is able to see and change: why a security group can filter on port but not on URL path, why your service logs the load balancer's address instead of the client's, and why a 502 means the network between client and proxy is fine.

What follows traces one `curl https://example.com/` to its first response byte, at overview depth.

## How it works

### The layers and the numbers engineers say

The Internet protocol suite defines four layers: link, internet, transport and application [@rfc1122]. Day-to-day speech uses the numbers of the seven-layer OSI model instead, whose bottom four layers are physical, data link, network and transport [@ms-osi]. AWS, for example, describes an Application Load Balancer as working at "the seventh layer" and a Network Load Balancer at the fourth [@aws-alb] [@aws-nlb].

| Number | OSI name | TCP/IP layer | Unit | Addressed by | You meet it as |
|---|---|---|---|---|---|
| L1 | Physical | (below link) | bits | n/a | cable, radio, "link down" |
| L2 | Data link | Link | frame | MAC address | Ethernet, ARP, switches |
| L3 | Network | Internet | packet (IP datagram) | IP address | route tables, routers, TTL |
| L4 | Transport | Transport | TCP segment, UDP datagram | port | TCP, UDP, NLB, NAT |
| L7 | Application | Application | message | name, URL | DNS, HTTP, ALB, reverse proxies |

The unit names (segment, datagram, packet, frame) are the ones RFC 1122 defines [@rfc1122]. L5 and L6 are missing on purpose: the Internet suite does not subdivide the application layer and folds OSI's presentation layer into it [@rfc1122]. TLS has no clean number. It runs over a TCP connection and under HTTP [@rfc9110]; in practice "L7" is used for anything that must terminate TLS to do its job.

Each layer gives the one above a narrow promise. IP promises only best effort: datagrams may arrive damaged, duplicated, out of order or not at all, and anything stronger is the job of the layers above [@rfc1122]. TCP adds reliability, ordering and flow control end to end [@rfc1122].

### Encapsulation

Going down the stack, each layer prepends its own header and treats everything from above as opaque payload. A TCP segment is carried inside an IP datagram, which is carried inside a link-layer frame [@rfc1122].

```
 application bytes (TLS records carrying the HTTP request)
+----------------------------------------------------------------+
|                           payload                              |
+----------------------------------------------------------------+
        | TCP adds ports, sequence numbers, flags
        v
+----------+-----------------------------------------------------+
| TCP hdr  |                     payload                         |
| >= 20 B  |                                                     |
+----------+-----------------------------------------------------+
        | IP adds source/destination address, TTL, protocol
        v
+---------+----------+-------------------------------------------+
| IP hdr  | TCP hdr  |                 payload                   |
| >= 20 B |          |                                           |
+---------+----------+-------------------------------------------+
        | Ethernet adds destination/source MAC, EtherType
        v
+---------+---------+----------+---------------------------------+
| Eth hdr | IP hdr  | TCP hdr  |             payload             |
|  14 B   |         |          |                                 |
+---------+---------+----------+---------------------------------+
          |<------- at most 1500 bytes on Ethernet ------------->|
```

Sizes: the IPv4 header length field counts 32-bit words with a minimum of 5, so 20 bytes without options [@rfc791]; the fixed TCP header is likewise five 32-bit words before options [@rfc9293]; Linux defines the Ethernet header as 14 bytes (two 6-byte addresses plus a 2-byte type) and the payload limit as 1500 [@linux-if-ether], matching the 1500-byte maximum IP datagram RFC 894 gives for Ethernet [@rfc894]. Worked out: 1500 - 20 - 20 = 1460 bytes of application data per full-size packet when neither header carries options. What happens when a path cannot carry 1500 is covered in [ICMP, MTU and fragmentation](topic:icmp-mtu).

The receiver reverses the process, and each header says who gets the payload next: EtherType `0x0800` means "hand this to IP" [@rfc894], the IP Protocol field names the transport [@rfc791], the TCP destination port selects the listening application [@rfc9293], and the HTTP `Host` field (or `:authority`) selects the site on a server that hosts many [@rfc9110].

### Step 1: name to address (DNS)

`curl` parses the URL. The scheme `https` with no explicit port means TCP port 443 [@rfc9110]. It still needs an IP address, so it asks the OS, whose stub resolver forwards the question to a configured recursive resolver and waits for a final answer, not a referral [@rfc1034]. Standard queries normally go over UDP to port 53 [@rfc1035].

That DNS query is itself a packet that makes the journey described in steps 2 and 5, only to a different destination. A DNS failure can therefore be a network failure in disguise. Resolution, caching and record types belong to [DNS resolution](topic:dns).

### Step 2: local or remote (the route decision)

With a destination address in hand, the IP layer picks a next hop. The host applies its address mask: if the destination falls in the same network as one of its own addresses, it sends directly to the destination; otherwise it sends to a gateway on its connected network [@rfc1122]. For a public address from a laptop or an EC2 instance, the answer is almost always "the default gateway". Prefix arithmetic is in [IP addressing and subnetting](topic:ip-addressing); route tables with more than one entry are in [IP routing and forwarding](topic:ip-routing).

### Step 3: next hop to MAC address (ARP)

IP has chosen a next-hop IP address, but Ethernet delivers to MAC addresses. The host looks up the next hop in its ARP table; on a miss it broadcasts an ARP request on the local segment and the owner of that IP replies directly with its MAC [@rfc826]. Hosts cache the result and must expire stale entries [@rfc1122].

The point that trips people up: for a remote destination the host resolves the MAC of the **gateway**, not of the destination. The frame is addressed to the gateway's MAC while the packet inside is addressed to the server's IP. Details are in [Ethernet, ARP and switching](topic:ethernet-arp).

### Step 4: open a connection (TCP)

The client sends a SYN to the server's IP on port 443, the server answers with SYN+ACK, and the client completes with an ACK. This three-way handshake establishes the connection [@rfc9293], and costs one round trip before the client can send data. Each of the three segments is an independent IP packet that crosses every hop below. See [TCP](topic:tcp).

### Step 5: across the path, who reads and rewrites what

Every device on the path looks at a different depth of the same packet.

| Device | Reads to decide | Rewrites | State it keeps |
|---|---|---|---|
| Switch (L2) | destination MAC | nothing above L2 | MAC-to-port table |
| Router (L3) | destination IP | new L2 header, TTL, IP checksum | route table only |
| NAT (L3/L4) | IPs and ports | source IP and port (outbound), checksums | one mapping per connection |
| L4 load balancer | IPs and ports | forwards the connection to a chosen target | per-connection |
| L7 proxy / load balancer | the HTTP request | everything: it is a new connection | two connections per client |

**Switch.** A bridge works at L2 and forwards frames according to their destination MAC address [@linux-bridge]. It learns which port each MAC lives on from the source address of received frames, ages those entries out, and floods a unicast frame whose destination it has not learned [@linux-bridge]. It does not need the IP header at all.

**Router.** A router removes the link-layer header the packet arrived with, modifies the IP header, and adds a fresh link-layer header for the next segment [@rfc1812]. The modification is small: it must decrement TTL by at least one [@rfc1812], and because TTL is covered by the IP header checksum, the checksum is recomputed at each hop [@rfc791]. When TTL reaches zero the router discards the packet and sends an ICMP Time Exceeded message back to the source, which is the mechanism `traceroute` relies on [@rfc1812]. Source and destination IP survive a plain router untouched; MAC addresses never survive one.

**NAT.** A NAPT device, such as a home router or a cloud NAT gateway, breaks the "IP addresses are end to end" assumption on purpose. On the way out it replaces the private source address and source port with its own public address and a port it assigns, and applies the reverse translation to replies [@rfc3022]. Since the TCP checksum covers a pseudo-header that includes the IP addresses [@rfc9293], the NAT must fix the TCP checksum as well as the IP one [@rfc3022]. It keeps state per connection to do this [@rfc3022], which is where idle timeouts and port exhaustion come from; see [NAT](topic:nat).

**L4 load balancer.** It selects a target for each connection from transport-level information and passes the traffic on without interpreting it [@aws-nlb]. It cannot route on a URL path because it never parses one.

**L7 proxy or load balancer.** A reverse proxy acts as the origin server toward the client and forwards requests to other servers over separate connections; a request through a chain of intermediaries crosses one connection per link [@rfc9110]. An ALB with an HTTPS listener terminates the client's connection and decrypts the request before choosing a target [@aws-alb]. Your application therefore sees a TCP connection from the proxy, and the client's TCP and TLS sessions end at the proxy. [Forward and reverse proxies](topic:proxies) and [Load balancing](topic:load-balancing) own the consequences.

The same request observed at three points, with example addresses and an example initial TTL of 64:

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

Nothing in the third row came from the client. Whatever the backend learns about the client arrives inside the HTTP message, because the proxy put it there.

### Step 6: authenticate and encrypt (TLS)

On the established TCP connection the client sends a ClientHello. It carries, among other things, the server name it wants (SNI) so a server hosting many sites can pick the right certificate [@rfc6066], and the list of application protocols it speaks (ALPN), from which the server picks one inside the handshake with no extra round trip [@rfc7301]. The server replies with ServerHello; in TLS 1.3 every handshake message after ServerHello is encrypted, and the client can send application data right after its own Finished, one round trip after the ClientHello [@rfc8446].

Consequence for the path: once TLS is up, switches, routers, NATs and L4 balancers still see L2 to L4 headers, but only an endpoint that terminates TLS sees the HTTP request. See [TLS](topic:tls).

### Step 7: the request and the first byte (HTTP)

Inside the TLS session, curl sends `GET /` with the target host in `Host` or `:authority` [@rfc9110]. The server (or the proxy fronting it) sends back a status line and headers: the first response byte. Methods, status codes and headers are in [HTTP semantics](topic:http).

Counting round trips for a cold request: one for DNS (if the resolver has the answer cached), one for TCP, one for TLS 1.3, one for the HTTP exchange.

## Practical examples

### See the stages as timings

`curl -w` prints cumulative timers, all measured from the start of the transfer: `time_namelookup` (name resolved), `time_connect` (TCP connected), `time_appconnect` (TLS handshake done), `time_starttransfer` (first response byte) [@curl-manpage].

```
$ curl -sS -o /dev/null -w 'dns=%{time_namelookup} tcp=%{time_connect} \
tls=%{time_appconnect} ttfb=%{time_starttransfer}\n' https://example.com/
dns=0.009552 tcp=0.013887 tls=0.023690 ttfb=0.032966
```

Output from a run on 2026-11-30. Subtract neighbours to get per-stage cost:

| Stage | Calculation | Time |
|---|---|---|
| DNS | 9.6 | 9.6 ms |
| TCP handshake | 13.9 - 9.6 | 4.3 ms |
| TLS handshake | 23.7 - 13.9 | 9.8 ms |
| Request to first byte | 33.0 - 23.7 | 9.3 ms |

Interpreting these numbers is part of [Network troubleshooting method and tools](topic:troubleshooting-method).

### See the stages as events

Trimmed `curl -sv` output from the same machine, with the layer each line belongs to:

```
* Host example.com:443 was resolved.               <- DNS done
* IPv4: 104.20.23.154, 172.66.147.243
*   Trying 104.20.23.154:443...                    <- SYN sent (L3/L4)
* Connected to example.com (104.20.23.154) port 443   <- TCP up
* ALPN: curl offers h2,http/1.1                    <- inside ClientHello
* (304) (OUT), TLS handshake, Client hello (1):
* (304) (IN), TLS handshake, Server hello (2):
* (304) (IN), TLS handshake, Certificate (11):
* (304) (IN), TLS handshake, Finished (20):
* (304) (OUT), TLS handshake, Finished (20):
* SSL connection using TLSv1.3 / AEAD-CHACHA20-POLY1305-SHA256 / ...
* ALPN: server accepted h2                         <- TLS up
> GET / HTTP/2                                     <- HTTP request
> Host: example.com
< HTTP/2 200                                       <- first response byte
```

The last line that printed is the last layer that worked.

### See the host's own decisions (Linux)

`ip route get` asks the kernel which route it would use for one destination [@man-ip-route]. Output shape, with example addresses:

```
$ ip route get 104.20.23.154
104.20.23.154 via 10.0.1.1 dev eth0 src 10.0.1.23 uid 1000
    cache
```

`via 10.0.1.1` is the next hop from step 2. Then check that the next hop resolved at L2:

```
$ ip neigh show 10.0.1.1
10.0.1.1 dev eth0 lladdr 02:00:5e:10:00:01 REACHABLE
```

`REACHABLE` and `STALE` are usable entries; `INCOMPLETE` means resolution has not succeeded yet and `FAILED` means probing gave up [@man-ip-neighbour].

To watch headers change, capture with `tcpdump -e -n`: `-e` prints the link-level header, so MAC addresses appear next to the IPs and ports [@tcpdump-man]. Capturing the same flow on both sides of a router or NAT shows the rewrites in the table above. Reading captures is in [Packet capture and analysis](topic:packet-analysis).

## Failure modes

Each symptom pins the failure to a layer because of what must already have worked for it to appear.

| Symptom | Failed at | What it proves | Confirm with |
|---|---|---|---|
| `curl: (6) Could not resolve host` [@curl-manpage] | DNS | Nothing yet about the path to the server | `dig example.com`, then check the path to the resolver |
| Neighbour entry `FAILED` or `INCOMPLETE` for the gateway [@man-ip-neighbour] | L2 | Next hop is not answering ARP on this segment | `ip neigh show` |
| Connect stalls, then `curl: (28)` timeout [@curl-manpage] | L3 or L4, silently | No SYN+ACK and no reset came back: packets dropped somewhere (no route, or a filter) | `ip route get`; capture for unanswered SYNs |
| `curl: (7) Failed to connect`, immediately, "connection refused" [@curl-manpage] | L4 | The host is reachable at L3: a reset is what TCP sends when a SYN matches no connection [@rfc9293] | Is the process listening on that port and address? |
| ICMP Time Exceeded, traceroute repeating hops | L3 | TTL ran out in transit [@rfc1812]; ending routing loops is one of the two jobs of TTL [@rfc1122] | `traceroute` |
| `curl: (35) SSL connect error` [@curl-manpage] | TLS | DNS, routing and TCP all worked | `curl -v`, see [TLS](topic:tls) |
| HTTP 502 or 504 | Behind the proxy | Client-to-proxy is healthy at every layer; the status is generated by a gateway that got an invalid or no timely response from its upstream [@rfc9110] | Proxy logs and target health, see [Forward and reverse proxies](topic:proxies) |

Two cautions. A reset or refusal can come from a middlebox instead of the destination host, so "refused" proves that something at L4 answered, not which box. And a timeout only says no answer arrived; the outbound packet or the reply may be the one that was lost.

## Trade-offs

**L4 or L7 at the front door.** An L7 balancer can route on host and path because it terminates the connection and reads the request [@aws-alb], but it then owns certificates, becomes a second TCP/TLS endpoint with its own timeouts, and hides the client's address from the backend at L3. An L4 balancer does none of that and cannot make any decision that needs HTTP [@aws-nlb]. The decision is covered in [Load balancing](topic:load-balancing).

**Where TLS ends.** Every hop that terminates TLS can read and modify requests, which is what makes caching, routing and WAF rules possible, and is also exactly the set of hops you must trust. Passing TLS through gives up those features and that exposure together.

**Top-down or bottom-up debugging.** Starting at the application (`curl -v`) is fast and usually enough, because the first stage that fails names the layer. Starting at the bottom (link, ARP, route) is slower but necessary when the top-down view is ambiguous, for example when a timeout could be DNS transport, routing or a filter.

**How literally to take the model.** The layers are a vocabulary, not an enforcement mechanism. NAT is nominally an IP-layer function yet rewrites TCP ports [@rfc3022]; an L7 proxy replaces every layer below it. Use the numbers to say what a device inspects, and check the device's documentation for what it changes.

## Troubleshooting

A procedure for "my client cannot reach the service".

1. **Run `curl -v --connect-timeout 5 https://host/`** and note the last stage that completed. `--connect-timeout` bounds the connection phase so a silent drop fails fast [@curl-manpage]. The exit code alone often answers the question: 6 is DNS, 7 is a failed connect, 28 is a timeout, 35 (handshake) or 60 (certificate verification) is TLS [@curl-manpage].
2. **Failed before "Trying ..."**: it is DNS. Query the name with `dig`. If the resolver itself is unreachable, treat that as a path problem to the resolver's IP and continue at step 4.
3. **"Trying ..." then nothing**: SYNs are not being answered. Go to step 4. **Immediate refusal**: the path works; check the listener, its port and its bind address on the target.
4. **Check the host's own view.** `ip route get <ip>` for the chosen next hop and source address [@man-ip-route]; `ip neigh show <next-hop>` for L2 resolution [@man-ip-neighbour]. A wrong source address or missing route here is a local problem.
5. **Local view is fine, still no SYN+ACK**: something on the path drops the packet or the reply. Enumerate the devices from step 5 of the trace (firewall rules, route tables on both sides, NAT) and test from a second vantage point, such as a host in the same subnet as the target. If it works from there, the fault is between the two vantage points.
6. **TCP connects, TLS fails**: read the TLS lines of `curl -v` and compare the name you asked for with the certificate; continue in [TLS](topic:tls).
7. **You get an HTTP status**: the network delivered the request to something. Identify which hop generated the response (proxy or application) before reading application logs. A 502 or 504 is the proxy reporting on its upstream [@rfc9110].

Each stage depends on all earlier ones, so every stage that succeeded removes whole classes of cause.

## Related topics

- [IP addressing and subnetting](topic:ip-addressing): the mask comparison behind the local-or-remote decision.
- [Ethernet, ARP and switching](topic:ethernet-arp): step 3 and switch behaviour in full.
- [IP routing and forwarding](topic:ip-routing): how routers choose the next hop; longest-prefix match.
- [NAT](topic:nat): the per-connection state behind the address and port rewrite.
- [DNS resolution](topic:dns), [UDP](topic:udp), [TCP](topic:tcp), [TLS](topic:tls), [HTTP semantics](topic:http): steps 1, 4, 6 and 7 in full.
- [Forward and reverse proxies](topic:proxies): what termination changes and how 502, 503 and 504 map to hops.
- [ICMP, MTU and fragmentation](topic:icmp-mtu): packet size limits and what `ping` and `traceroute` measure.
- [Network troubleshooting method and tools](topic:troubleshooting-method): the full version of the procedure above.

Defer: the OSI session and presentation layers as separate concepts, which correspond to nothing you operate; and the kernel-level path of a packet, covered in [The Linux network stack](topic:linux-network-stack).
