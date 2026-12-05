---
domain: networking
topic: tcp
type: guide
title: TCP
updated: 2026-12-05
word_budget: 3200
references:
  - id: rfc9293
    title: "RFC 9293: Transmission Control Protocol (TCP)"
    url: https://www.rfc-editor.org/rfc/rfc9293
    org: IETF
    author: W. Eddy (Ed.)
    published: 2022-08
    accessed: 2026-12-03
    section: "3.3.2 State Machine Overview; 3.4 Sequence Numbers; 3.5 Establishing a Connection; 3.5.1-3.5.3 Half-open connections and resets; 3.6 Closing a Connection; 3.7.4 Nagle Algorithm; 3.8 Data Communication; 3.9.2.2 ICMP Messages; Appendix A.3"
    kind: spec
    anchors:
      - quote: "the MSL is taken to be 2 minutes"
        supports: "MSL is 2 minutes, so TIME-WAIT is 2xMSL"
      - quote: "the delay MUST be less than 0.5 seconds"
        supports: "Delayed ACK must be under 500 ms"
      - quote: "an acknowledgment of sequence number X indicates that all octets up to but not including X have been received"
        supports: "An acknowledgement number X means I have everything up to but not including X (cumulative ACK)"
      - quote: "There are security issues that result if an off-path attacker is able to predict or guess ISN values"
        supports: "Each connection starts at an ISN chosen to be hard for an off-path attacker to guess"
      - quote: "For this specification the MSL is taken to be 2 minutes"
        supports: "The RFC requires TIME-WAIT to last 2xMSL, with MSL taken as 2 minutes"
      - quote: "SHOULD send the first zero-window probe when a zero window has existed for the retransmission timeout period"
        supports: "The sender must stop, then probe periodically; first probe after one RTO"
      - quote: "SHOULD increase exponentially the interval between successive probes"
        supports: "Zero-window probes back off exponentially so a lost window-reopening ACK cannot deadlock the connection"
      - quote: "The sending TCP peer must regularly transmit at least one octet of new data"
        supports: "The sender must keep probing as long as probes are acknowledged, so a lost window-reopening ACK cannot deadlock the connection"
      - quote: "Since there can be problematic interactions between the Nagle algorithm and delayed acknowledgments"
        supports: "RFC 9293 calls the Nagle and delayed-ACK interaction problematic and notes some implementations use minor variations"
      - quote: "there MUST be a way for an application to disable the Nagle algorithm on an individual connection"
        supports: "RFC 9293 requires a per-connection way to disable Nagle"
      - quote: "selects a new 32-bit ISN"
        supports: "Sequence space is 32 bits and each connection starts at an initial sequence number (ISN)"
  - id: rfc1122
    title: "RFC 1122: Requirements for Internet Hosts -- Communication Layers"
    url: https://www.rfc-editor.org/rfc/rfc1122
    org: IETF
    author: R. Braden (Ed.)
    published: 1989-10
    accessed: 2026-11-30
    section: "4.2.3.6 TCP Keep-Alives"
    kind: spec
    anchors:
      - quote: "MUST default to no less than two hours"
        supports: "Keepalive idle interval defaults to no less than two hours"
  - id: rfc6298
    title: "RFC 6298: Computing TCP's Retransmission Timer"
    url: https://www.rfc-editor.org/rfc/rfc6298
    org: IETF
    author: V. Paxson, M. Allman, J. Chu, M. Sargent
    published: 2011-06
    accessed: 2026-11-30
    section: "2 The Basic Algorithm; 3 Taking RTT Samples; 5 Managing the RTO Timer"
    kind: spec
    anchors:
      - quote: "SHOULD set RTO <- 1 second"
        supports: "Initial RTO is 1 second before any RTT measurement"
      - quote: "A maximum value MAY be placed on RTO provided it is at least 60 seconds"
        supports: "RTO ceiling, if any, must be at least 60 s"
      - quote: "if it is less than 1 second, then the RTO SHOULD be rounded up to 1 second"
        supports: "The RFC recommends a 1 second RTO floor; Linux instead uses a lower floor"
  - id: rfc5681
    title: "RFC 5681: TCP Congestion Control"
    url: https://www.rfc-editor.org/rfc/rfc5681
    org: IETF
    author: M. Allman, V. Paxson, E. Blanton
    published: 2009-09
    accessed: 2026-11-30
    section: "3.2 Fast Retransmit/Fast Recovery"
    kind: spec
    anchors:
      - quote: "uses the arrival of 3 duplicate ACKs"
        supports: "Three duplicate ACKs trigger fast retransmit"
  - id: rfc2018
    title: "RFC 2018: TCP Selective Acknowledgment Options"
    url: https://www.rfc-editor.org/rfc/rfc2018
    org: IETF
    author: M. Mathis, J. Mahdavi, S. Floyd, A. Romanow
    published: 1996-10
    accessed: 2026-11-30
    section: "1 Introduction; 2 Sack-Permitted Option; 3 Sack Option Format"
    kind: spec
  - id: rfc7323
    title: "RFC 7323: TCP Extensions for High Performance"
    url: https://www.rfc-editor.org/rfc/rfc7323
    org: IETF
    author: D. Borman, B. Braden, V. Jacobson, R. Scheffenegger (Ed.)
    published: 2014-09
    accessed: 2026-11-30
    section: "2 TCP Window Scale Option"
    kind: spec
    anchors:
      - quote: "The maximum scale exponent is limited to 14 for a maximum permissible receive window size of 1 GiB"
        supports: "Window scale shift at most 14, max window 1 GiB"
  - id: linux-tcp7
    title: "tcp(7) - Linux manual page"
    url: https://man7.org/linux/man-pages/man7/tcp.7.html
    org: Linux man-pages project
    accessed: 2026-12-03
    section: "/proc interfaces (tcp_keepalive_*, tcp_retries2, tcp_syn_retries); Socket options (TCP_NODELAY, TCP_USER_TIMEOUT); ERRORS"
    kind: official-docs
    volatility: slow
    anchors:
      - quote: "will override keepalive"
        supports: "TCP_USER_TIMEOUT overrides keepalive when both are set"
      - quote: "tcp_syn_retries (integer; default: 6; since Linux 2.2)"
        supports: "tcp_syn_retries default is 6"
      - quote: "Keep-alives are sent only when the SO_KEEPALIVE socket option is enabled."
        supports: "Linux keepalive probes are sent only on sockets with SO_KEEPALIVE enabled"
      - quote: "retrying for up to approximately 127 seconds"
        supports: "the default of 6 SYN retries corresponds to about 127 s before connect fails"
      - quote: "tcp_keepalive_time (integer; default: 7200; since Linux 2.2)"
        supports: "Linux keepalive idle default is 7200 s"
      - quote: "The default value is 6, which corresponds to retrying for up to approximately 127 seconds"
        supports: "SYN at t=0, retransmitted after 1, 2, 4, 8, 16, 32 s, failing 64 s later: about 127 s"
  - id: linux-ip-sysctl
    title: "IP Sysctl - The Linux Kernel documentation"
    url: https://docs.kernel.org/networking/ip-sysctl.html
    org: The Linux kernel
    accessed: 2026-11-30
    section: "TCP variables"
    kind: official-docs
    anchors:
      - quote: "yields a hypothetical timeout of 924.6 seconds"
        supports: "tcp_retries2 default 15 gives a lower bound of about 924.6 s"
      - quote: "The default value of 15 yields a hypothetical timeout of 924.6 seconds and is a lower bound for the effective timeout"
        supports: "Linux gives up on an established connection after tcp_retries2 (default 15) backed-off retransmissions, about 924 seconds at minimum"
      - quote: "Possible Values: 1000 - 120,000 Default: 120,000"
        supports: "Linux uses a 120 s RTO ceiling (tcp_rto_max_ms 120,000) by default"
      - quote: "Tail loss probe (TLP) converts RTOs occurring due to tail losses into fast recovery"
        supports: "Linux normally sends a tail loss probe first, which turns such a loss into fast recovery; only when that fails does the RTO fire"
      - quote: "With this the final timeout for an active TCP connection attempt will happen after 131seconds"
        supports: "Current kernels send the first few SYN retries at a constant 1 s interval, which the kernel documentation totals as 131 s"
  - id: linux-snmp-counter
    title: "SNMP counter - The Linux Kernel documentation"
    url: https://docs.kernel.org/networking/snmp_counter.html
    org: The Linux kernel
    accessed: 2026-11-30
    section: "General TCP counters; TCP abort; TCP retransmit counters"
    kind: official-docs
  - id: linux-tcp-h
    title: "Linux v6.12 source: include/net/tcp.h"
    url: https://raw.githubusercontent.com/torvalds/linux/v6.12/include/net/tcp.h
    org: The Linux kernel
    accessed: 2026-11-30
    section: "TCP_TIMEWAIT_LEN, TCP_DELACK_MIN, TCP_DELACK_MAX, TCP_RTO_MIN, TCP_RTO_MAX"
    kind: other
    anchors:
      - quote: "#define TCP_TIMEWAIT_LEN (60*HZ)"
        supports: "Linux TIME-WAIT is a fixed 60 seconds"
      - quote: "#define TCP_RTO_MAX ((unsigned)(120*HZ))"
        supports: "Linux RTO ceiling is 120 s"
      - quote: "define TCP_RTO_MIN ((unsigned)(HZ/5))"
        supports: "Linux uses a 200 ms RTO floor (HZ/5) by default"
      - quote: "maximal time to delay before sending an ACK"
        supports: "Linux's delayed-ACK timer ranges from 40 ms to 200 ms (TCP_DELACK_MAX is HZ/5, TCP_DELACK_MIN is HZ/25)"
      - quote: "minimal time to delay before sending an ACK"
        supports: "Delayed-ACK gap on an idle network: Nagle waiting on a delayed ACK, 40 ms (HZ/25) or more"
  - id: linux-tcp-input
    title: "Linux v6.12 source: net/ipv4/tcp_input.c"
    url: https://raw.githubusercontent.com/torvalds/linux/v6.12/net/ipv4/tcp_input.c
    org: The Linux kernel
    accessed: 2026-11-30
    section: "tcp_reset()"
    kind: other
  - id: linux-connect2
    title: "connect(2) - Linux manual page"
    url: https://man7.org/linux/man-pages/man2/connect.2.html
    org: Linux man-pages project
    accessed: 2026-11-30
    section: "ERRORS"
    kind: official-docs
    anchors:
      - quote: "the timeout may be very long when syncookies are enabled on the server"
        supports: "connect() ETIMEDOUT may take very long with server syncookies"
      - quote: "Timeout while attempting connection."
        supports: "ETIMEDOUT from connect() means timeout while attempting the connection"
  - id: linux-socket7
    title: "socket(7) - Linux manual page"
    url: https://man7.org/linux/man-pages/man7/socket.7.html
    org: Linux man-pages project
    accessed: 2026-11-30
    section: "Signals; SO_KEEPALIVE; SO_REUSEADDR"
    kind: official-docs
    anchors:
      - quote: "When enabled, a close(2) or shutdown(2) will not return until all queued messages for the socket have been successfully sent or the linger timeout has been reached."
        supports: "SO_LINGER enabled blocks close until data sent or timeout"
      - quote: "Otherwise, the call returns immediately and the closing is done in the background."
        supports: "Without linger, close returns at once and closing is in the background"
      - quote: "For AF_INET sockets this means that a socket may bind, except when there is an active listening socket bound to the address."
        supports: "SO_REUSEADDR allows bind unless a socket is actively listening on the address"
      - quote: "Enable sending of keep-alive messages on connection- oriented sockets."
        supports: "SO_KEEPALIVE is the socket option that enables sending keep-alive messages"
      - quote: "SIGPIPE is sent to the writing process and EPIPE is returned"
        supports: "Write to a shut-down socket: SIGPIPE and EPIPE"
  - id: ss8
    title: "ss(8) - Linux manual page"
    url: https://man7.org/linux/man-pages/man8/ss.8.html
    org: iproute2
    accessed: 2026-11-30
    section: "OPTIONS (-o, -i); STATE-FILTER"
    kind: official-docs
    anchors:
      - quote: "All standard TCP states: established , syn-sent , syn-recv , fin-wait-1 , fin-wait-2 , time-wait , closed , close-wait , last-ack , listening and closing."
        supports: "ss state names are lower-case RFC names (syn-recv abbreviated)"
      - quote: "persist : zero window probe timer"
        supports: "ss -o persist timer is the zero-window probe timer"
      - quote: "keepalive : tcp keep alive timer"
        supports: "ss timer name keepalive"
      - quote: "timewait : timewait stage timer"
        supports: "ss timer name timewait"
  - id: nstat8
    title: "nstat(8) - Linux manual page"
    url: https://man7.org/linux/man-pages/man8/nstat.8.html
    org: iproute2
    accessed: 2026-11-30
    section: "DESCRIPTION; OPTIONS"
    kind: official-docs
  - id: netstat8
    title: "netstat(8) - Linux manual page"
    url: https://man7.org/linux/man-pages/man8/netstat.8.html
    org: net-tools
    accessed: 2026-11-30
    section: "DESCRIPTION; --statistics"
    kind: official-docs
  - id: tcpdump1
    title: "tcpdump(1) man page"
    url: https://www.tcpdump.org/manpages/tcpdump.1.html
    org: The Tcpdump Group
    accessed: 2026-11-30
    section: "OUTPUT FORMAT, TCP Packets; -S option"
    kind: official-docs
  - id: pcap-filter7
    title: "pcap-filter(7) man page"
    url: https://www.tcpdump.org/manpages/pcap-filter.7.html
    org: The Tcpdump Group
    accessed: 2026-11-30
    section: "tcpflags field values; EXAMPLES"
    kind: official-docs
  - id: node-errors
    title: "Node.js v22 documentation: Errors"
    url: https://nodejs.org/docs/latest-v22.x/api/errors.html
    org: OpenJS Foundation
    accessed: 2026-11-30
    section: "Common system errors"
    kind: official-docs
  - id: node-net
    title: "Node.js v22 documentation: Net"
    url: https://nodejs.org/docs/latest-v22.x/api/net.html
    org: OpenJS Foundation
    accessed: 2026-11-30
    section: "socket.setKeepAlive(); socket.setNoDelay(); socket.setTimeout(); Event: 'end'; server.listen()"
    kind: official-docs
    anchors:
      - quote: "TCP_KEEPCNT=10 TCP_KEEPINTVL=1"
        supports: "Node setKeepAlive uses 10 probes 1 s apart"
      - quote: "then the socket will automatically end the writable side when the readable side ends"
        supports: "Node avoids this: with the default allowHalfOpen false it ends the writable side automatically when the peer's FIN arrives"
  - id: node-http
    title: "Node.js v22 documentation: HTTP"
    url: https://nodejs.org/docs/latest-v22.x/api/http.html
    org: OpenJS Foundation
    accessed: 2026-12-03
    section: "http.createServer() options (noDelay); http.request() event order"
    kind: official-docs
    anchors:
      - quote: "v18.0.0 The noDelay option now defaults to true"
        supports: "Node HTTP server disables Nagle by default since v18"
---

## Why it matters

TCP turns IP's lossy, unordered packets into a reliable, ordered byte stream. Every HTTP/1.1 and HTTP/2 request, database query and Redis command rides on it, and its state machine is what you are looking at when a `curl` hangs, a pool hands you a dead socket, or Node throws `ECONNRESET`.

Most TCP-level production problems reduce to four questions: which packet did not arrive, which timer is running, who sent the RST, and whose buffer is full.

## The 80/20

- TCP numbers every byte, and a cumulative ACK of X means everything before X has arrived [@rfc9293]. Loss is repaired by retransmission, so most hangs come down to which packet did not arrive.
- The retransmission timer is derived from measured round-trip time, and each expiry retransmits and doubles the RTO [@rfc6298]. Three duplicate ACKs trigger fast retransmit without waiting for it [@rfc5681].
- Retransmission is bounded: Linux gives up on an established connection after `tcp_retries2` (default 15) backed-off retransmissions, about 924 seconds at minimum [@linux-ip-sysctl] [@linux-tcp7]. Both far exceed any sane request deadline, hence application timeouts.
- A half-open connection is invisible until you send: a rebooted peer answers with RST, a vanished path answers with nothing [@rfc9293].
- TIME-WAIT is held by whichever side closed first, and while it lasts the tuple is unavailable [@rfc9293].

Defer: SACK details, the full state diagram, Nagle and delayed-ACK tuning, and [congestion control](topic:tcp-congestion-control).

## How it works

### Segments, sequence numbers and acknowledgements

TCP numbers every byte. A segment carries the sequence number of its first data byte, and an acknowledgement number X means "I have everything up to but not including X" (cumulative ACK) [@rfc9293]. SYN and FIN each consume one sequence number, which is why they can be acknowledged and retransmitted like data; a bare ACK consumes none [@rfc9293]. The sender tracks `SND.UNA` (oldest unacknowledged byte) and `SND.NXT` (next byte to send); the receiver tracks `RCV.NXT` [@rfc9293].

Three consequences:

- TCP has no message boundaries. One `socket.write()` may arrive as several `'data'` events or be merged with the next write. Framing is the application protocol's job.
- An ACK means the peer's kernel has the bytes, not that the peer application read or processed them.
- Sequence space is 32 bits and each connection starts at an initial sequence number (ISN) chosen to be hard for an off-path attacker to guess [@rfc9293].

### Opening and closing: the state machine

```
 Client (active open)                  Server (passive open)
 CLOSED                                LISTEN
   |------ SYN seq=x ----------------->|
 SYN-SENT                              SYN-RECEIVED
   |<----- SYN,ACK seq=y ack=x+1 ------|
 ESTABLISHED                           |
   |------ ACK ack=y+1 --------------->|
   |                                   ESTABLISHED
   |<========== data, ACKs ===========>|
   |                                   |
   |------ FIN seq=m ----------------->|   client calls close
 FIN-WAIT-1                            CLOSE-WAIT
   |<----- ACK ack=m+1 ----------------|
 FIN-WAIT-2                            |   server may still send
   |<----- FIN seq=n ------------------|   server calls close
 TIME-WAIT                             LAST-ACK
   |------ ACK ack=n+1 --------------->|
   |  (wait 2*MSL)                     CLOSED
 CLOSED
```

The handshake exchanges ISNs and proves both directions work before any state is trusted; the options that shape the rest of the connection (MSS, window scale, SACK-permitted) travel on the SYN segments and cannot be added later [@rfc9293] [@rfc7323] [@rfc2018]. Until the final ACK arrives the server holds a half-finished connection; how Linux queues those and what happens when the queues overflow is in the deep dive and in [ports and sockets](topic:sockets-ports).

Closing is per direction. A FIN means "I have no more data to send", not "stop talking to me": the side that receives it sits in CLOSE-WAIT until its own application closes, and may keep sending in the meantime (a half-closed connection) [@rfc9293]. That makes the usual close four segments, though the middle ACK and FIN are often combined. State names in `ss` follow the RFC names in lower case (SYN-RECEIVED is abbreviated): `syn-sent`, `syn-recv`, `established`, `fin-wait-1`, `fin-wait-2`, `close-wait`, `last-ack`, `closing`, `time-wait` [@ss8].

Two states matter operationally:

- **CLOSE-WAIT** means the peer has closed and the kernel is waiting for the local application to call close [@rfc9293]. Sockets accumulating here are an application bug (a leaked socket), not a network problem. Node avoids the usual form of this: with the default `allowHalfOpen: false`, it ends the writable side automatically when the peer's FIN arrives [@node-net].
- **TIME-WAIT** is held by whichever side closed first. The RFC requires it to last 2×MSL, with MSL taken as 2 minutes [@rfc9293]; Linux uses a fixed 60 seconds [@linux-tcp-h]. It exists so a retransmitted FIN can be re-acknowledged and so delayed segments from the old connection die before the same 4-tuple is reused [@rfc9293]. Meanwhile the tuple is unavailable, which is how a client churning connections to one destination runs out of ephemeral ports (see [ports and sockets](topic:sockets-ports)). TIME-WAIT does not block restarting a Node server: Node sets `SO_REUSEADDR` on its sockets [@node-net], which allows binding unless another socket is actively listening on the address [@linux-socket7].

### Retransmission

The sender keeps a retransmission timer for the oldest unacknowledged data. The timeout (RTO) is derived from measured round-trip time: `RTO = SRTT + max(G, 4*RTTVAR)`, where SRTT is a smoothed RTT and RTTVAR its variation [@rfc6298]. Before any measurement the RTO is 1 second; each expiry retransmits the earliest unacknowledged segment and doubles the RTO [@rfc6298]. The RFC says to round RTO up to at least 1 second; Linux instead uses a 200 ms floor and a 120 s ceiling by default [@rfc6298] [@linux-ip-sysctl].

Waiting for a timer is slow, so there is a second trigger. A receiver that gets an out-of-order segment immediately re-sends an ACK for the last in-order byte; three such duplicate ACKs make the sender retransmit the missing segment without waiting for the RTO (fast retransmit) [@rfc5681]. With SACK, negotiated on the SYN, the receiver also lists the non-contiguous blocks it holds so the sender resends only the holes [@rfc2018].

What this means for latency: loss in the middle of a stream is repaired in about one round trip, because later segments generate duplicate ACKs. Loss of the last segment of a request or response has nothing behind it to trigger duplicates, so a timer repairs it. Linux normally sends a tail loss probe first, which turns such a loss into fast recovery; only when that fails does the RTO fire, with its 200 ms floor [@linux-ip-sysctl]. Loss of a SYN costs a full second, since there is no RTT estimate yet [@rfc6298].

Retransmission does not continue forever. Linux gives up on an established connection after `tcp_retries2` (default 15) backed-off retransmissions, a lower bound of about 924 seconds, and returns `ETIMEDOUT` [@linux-ip-sysctl] [@linux-tcp7]. A SYN is retried `tcp_syn_retries` (default 6) times, roughly two minutes, before `connect()` fails with `ETIMEDOUT` [@linux-tcp7] [@linux-connect2]. Both far exceed any sane request deadline, hence application timeouts ([timeouts and retries](topic:timeouts-retries)). How the sending rate reacts to loss is [congestion control](topic:tcp-congestion-control).

### Flow control and the zero window

Every segment advertises a receive window: how many bytes beyond the acknowledged point the receiver is prepared to accept, which tracks free space in its socket buffer [@rfc9293]. The header field is 16 bits; the window scale option multiplies it by up to 2^14, for a maximum of 1 GiB, and because the factor is sent only on SYN segments a capture that misses the handshake cannot interpret window values [@rfc7323].

When the receiving application stops reading, its buffer fills and the advertised window drops to zero. The sender must stop, then probe periodically (first probe after one RTO, backing off exponentially) so that a lost window-reopening ACK cannot deadlock the connection; as long as the probes are acknowledged the sender must keep the connection open, indefinitely [@rfc9293]. `ss -o` shows this as a `persist` timer [@ss8].

This is the bottom layer of backpressure. A Node process that pauses a stream or blocks its event loop stops draining the socket; the peer's kernel send buffer fills; the peer's writes queue up in its own process. Nothing is lost and no error is raised, so a zero-window stall looks like a hang with both hosts healthy.

### Resets

A RST aborts a connection immediately; no data is delivered reliably after it. TCP sends one when a segment arrives that cannot belong to any connection it knows, in particular a SYN for a port with no listener, or any segment for a connection that no longer exists [@rfc9293]. An application can also cause one deliberately (abortive close) or by closing a socket that still has unread received data, which Linux answers with a RST rather than a FIN [@linux-snmp-counter].

What the local application sees depends on the socket's state when the RST arrives. Linux maps it as follows [@linux-tcp-input]:

| State when RST arrives | errno | Meaning |
|---|---|---|
| SYN-SENT | `ECONNREFUSED` | The SYN was rejected |
| CLOSE-WAIT (peer's FIN already received) | `EPIPE` | You wrote to a connection the peer had closed |
| Any other | `ECONNRESET` | An open connection was aborted |

A timeout is the absence of an answer. A firewall that silently drops your SYN and a powered-off host look identical from the client (inference): SYN retransmissions, then `ETIMEDOUT`, which `connect(2)` documents as "Timeout while attempting connection" [@linux-connect2].

### Half-open connections and keepalive

A connection is half-open when one end has dropped its state without the other knowing, for example after a crash or reboot [@rfc9293]. The same symptom appears when a NAT or load balancer forgets the flow or the path is cut, even though both endpoints still hold state. TCP sends nothing on an idle connection, so the surviving end cannot tell. It finds out only when it sends: a peer that rebooted answers with RST; a peer or path that is gone answers with nothing and the sender retransmits until it times out [@rfc9293].

Keepalive is the optional idle-case fix: after a quiet period the kernel sends an empty probe that the peer must acknowledge. The standard requires it to be off by default and the default idle interval to be no less than two hours [@rfc1122]. Linux defaults are 7200 s idle, then 9 probes 75 s apart, and it applies only to sockets that set `SO_KEEPALIVE` [@linux-tcp7] [@linux-socket7]. Those defaults are useless against middleboxes that forget idle flows in minutes, so override them per socket: Node's `socket.setKeepAlive(true, initialDelay)` sets the idle time and uses 10 probes at 1 s intervals [@node-net].

Keepalive probes are sent only when nothing is outstanding [@rfc9293]. If you have written data to a dead peer, the retransmission timer governs, and that is the 15-minute case above unless you set `TCP_USER_TIMEOUT`, which caps how long transmitted data may stay unacknowledged before the kernel closes the connection with `ETIMEDOUT`. It does not change when retransmissions or probes are sent, and with `SO_KEEPALIVE` also set it overrides keepalive for deciding when to close after keepalive failure [@linux-tcp7].

### Nagle's algorithm and delayed ACK

Two optimisations that combine badly.

- **Nagle (sender):** while any sent data is unacknowledged, hold back small writes until the outstanding data is ACKed or a full-sized segment has accumulated [@rfc9293].
- **Delayed ACK (receiver):** do not ACK every segment immediately; wait briefly for a second segment or for outgoing data to piggyback on. The delay must be under 500 ms and there should be an ACK at least every second full-sized segment [@rfc9293]. Linux's delayed-ACK timer ranges from 40 ms to 200 ms [@linux-tcp-h].

The failure pattern is write-write-read: an application sends a request as two small writes (header, then body). The first goes out at once. The second is held by Nagle until the first is ACKed; the receiver is delaying that ACK because it has only seen one small segment and has no response to send until the body arrives. Each side waits for the other until the delayed-ACK timer fires. RFC 9293 calls the interaction problematic, notes that some implementations use minor variations, and requires a per-connection way to disable Nagle [@rfc9293].

`TCP_NODELAY` disables Nagle on a socket [@linux-tcp7]. Node's HTTP server has set it on incoming connections by default since v18 [@node-http]; for raw `net` sockets Nagle is on unless you pass `noDelay: true` or call `socket.setNoDelay()` [@node-net].

## Practical examples

### Reading a connection in tcpdump

tcpdump prints flags as letters: `S` SYN, `F` FIN, `P` PSH, `R` RST and `.` for ACK, so `[S.]` is SYN+ACK. After the SYN, sequence numbers are shown relative to the ISN unless you pass `-S` [@tcpdump1]. Illustrative trace (format per the man page, values invented):

```
$ tcpdump -ni eth0 'tcp port 8080'
IP 10.0.1.5.51324 > 10.0.2.9.8080: Flags [S], seq 1846213, win 64240,
   options [mss 1460,sackOK,TS val 1 ecr 0,nop,wscale 7], length 0
IP 10.0.2.9.8080 > 10.0.1.5.51324: Flags [S.], seq 99120, ack 1846214,
   win 65160, options [mss 1460,sackOK,TS val 9 ecr 1,nop,wscale 7]
IP 10.0.1.5.51324 > 10.0.2.9.8080: Flags [.], ack 1, win 502
IP 10.0.1.5.51324 > 10.0.2.9.8080: Flags [P.], seq 1:79, ack 1
IP 10.0.2.9.8080 > 10.0.1.5.51324: Flags [.], ack 79
IP 10.0.2.9.8080 > 10.0.1.5.51324: Flags [P.], seq 1:213, ack 79
IP 10.0.1.5.51324 > 10.0.2.9.8080: Flags [F.], seq 79, ack 213
IP 10.0.2.9.8080 > 10.0.1.5.51324: Flags [F.], seq 213, ack 80
IP 10.0.1.5.51324 > 10.0.2.9.8080: Flags [.], ack 214
```

To watch only connection lifecycle events on a busy host, filter on flags [@pcap-filter7]:

```
tcpdump -ni eth0 'tcp[tcpflags] & (tcp-syn|tcp-fin|tcp-rst) != 0'
```

The same symptoms from the wire:

| You see | It is |
|---|---|
| `[S]` repeated at growing intervals, nothing back | SYN dropped or host down: heading for a connect timeout |
| `[S]` then `[R.]` from the server | No listener (or a rejecting firewall): `ECONNREFUSED` |
| `[P.]` from you, `[R]` back | Peer has no such connection: `ECONNRESET` |
| Same `seq` range sent again | Retransmission |
| `win 0` from the peer | Peer application is not reading |

### The four errors in Node

| Node `error.code` | Typical `syscall` | What happened on the wire |
|---|---|---|
| `ECONNREFUSED` | `connect` | SYN answered by RST: nothing listening on that address and port [@linux-tcp-input] [@node-errors] |
| `ETIMEDOUT` | `connect`, `read` | No answer at all: SYN retries exhausted, or sent data never acknowledged, or keepalive probes unanswered [@linux-connect2] [@linux-tcp7] |
| `ECONNRESET` | `read`, `write` | RST received on an established connection [@linux-tcp-input] [@node-errors] |
| `EPIPE` | `write` | Write on a socket that has been shut down by the local or the remote end; SIGPIPE is sent as well unless suppressed [@linux-socket7] [@node-errors] |

Two Node specifics. `socket.setTimeout()` is Node's own inactivity timer: it emits `'timeout'` and leaves the connection open until you destroy it [@node-net]. And an HTTP client request whose connection closes before a response arrives fails with message `socket hang up` and code `ECONNRESET`; the documentation describes the trigger only as a premature connection close, so this code alone does not prove a RST was on the wire [@node-http].

### Inspecting live sockets

```
$ ss -tnoi state established '( dport = :5432 )'
Recv-Q Send-Q  Local Address:Port   Peer Address:Port
0      0       10.0.1.5:51324       10.0.2.9:5432
     timer:(keepalive,42sec,0)
     ts sack cubic rto:204 rtt:1.2/0.6 ato:40 mss:1448 cwnd:10
     lastsnd:18000 lastrcv:18000 lastack:18000 rcv_space:14480
```

Illustrative output; fields per ss(8): `timer:(name,expires,retrans)` where name is `on` (retransmission), `keepalive`, `timewait` or `persist` (zero-window probe); `rto` and `rtt/rttvar` in ms; `backoff` appears while the RTO is being doubled; `lastsnd`/`lastrcv`/`lastack` are ms since the last packet in each role [@ss8].

### Worked timers (Linux defaults)

- Connect to a black-holed address: SYN at t=0, retransmitted after 1, 2, 4, 8, 16, 32 s, failing 64 s later: about 127 s [@linux-tcp7]. Current kernels send the first few retries at a constant 1 s interval, which the kernel documentation totals as 131 s [@linux-ip-sysctl].
- Idle connection to a dead peer with `SO_KEEPALIVE` and system defaults: 7200 + 9 × 75 = 7875 s, about 2 h 11 min [@linux-tcp7].
- Same with Node `setKeepAlive(true, 30000)`: 30 s idle + 10 probes × 1 s, about 40 s [@node-net].

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| `connect ECONNREFUSED` immediately | Port has no listener; process down or bound to a different address | `ss -ltn` on the target; `[S]` then `[R.]` in a capture [@rfc9293] |
| Connect hangs, then `ETIMEDOUT` | SYN or SYN-ACK dropped: security group, NACL, routing, host down | Repeated `[S]` only; socket in `syn-sent` [@ss8] |
| Intermittent connects that take a second or more longer than usual | SYN loss, or listener's accept queue overflowing so SYNs are dropped | `TcpExtTCPSynRetrans` on the client; `TcpExtListenOverflows` on the server [@linux-snmp-counter] |
| `read ECONNRESET` on a pooled connection's first use | Half-open: peer or a middlebox dropped the idle connection | Your data segment answered by `[R]`; see [connection management](topic:connection-management) [@rfc9293] |
| `ECONNRESET` mid-response | Peer process crashed or closed with unread data in its buffer | `TcpExtTCPAbortOnClose` rising on the peer [@linux-snmp-counter] |
| `write EPIPE` | Kept writing after peer's FIN | `[F.]` from peer earlier in capture, your socket in `close-wait` [@linux-tcp-input] |
| Request hangs for minutes, no error | Peer vanished with data in flight; retransmitting with backoff | `ss -o` shows `timer:(on,...)` with a growing retrans count [@ss8] |
| Transfer stalls, both hosts healthy | Receiver not reading: zero window | `win 0` in capture; `persist` timer on sender [@rfc9293] [@ss8] |
| Small request/response exchanges take 40 ms or more with an idle network | Nagle waiting on a delayed ACK | Gap equals the receiver's delayed-ACK timer; vanishes with `TCP_NODELAY` [@linux-tcp-h] |
| Many sockets in `close-wait` | Local application not closing after peer FIN | `ss -tn state close-wait` [@rfc9293] |

## Trade-offs

**Nagle on or off.** Off (`TCP_NODELAY`) is the right default for request/response and interactive protocols. The cost: an application making many tiny writes now emits many tiny packets, so batch in user space (one write per message).

**How to detect a dead peer.** TCP keepalive costs nothing in the application but only covers idle connections, and its probes are invisible to L7 proxies. Application-level heartbeats (HTTP/2 PING, WebSocket ping, a `SELECT 1`) verify the whole path including the peer application. For dead-peer detection, use keepalive for idle connections and `TCP_USER_TIMEOUT` as the bound on unacknowledged data; as it overrides keepalive, keep it no shorter than the probe schedule (our inference) [@linux-tcp7]. Robust clients combine an idle check with a per-request deadline.

**Kernel timers versus application deadlines.** Kernel defaults survive outages lasting minutes. Sysctls change every socket on the host; a connect timeout and request deadline in the client are scoped and visible.

**Graceful versus abortive close.** FIN delivers everything sent and costs the closer a TIME-WAIT entry. RST frees state at once and discards undelivered data; the peer sees `ECONNRESET`. Reserve it for connections you already consider broken (see the deep dive).

## Troubleshooting

1. **Classify by error code.** Refused means a RST came back: look at the listener, not the network. Timed out means silence: look at firewalls, routing and host liveness. Reset means something with or without state for the connection aborted it: find who sent the RST. No error and no progress means a timer is running or a window is closed.
2. **Count sockets by state.** `ss -tan state syn-sent`, `state close-wait`, `state time-wait`, and `ss -s` for totals [@ss8]. A pile in one state is usually the diagnosis: `syn-sent` is unreachable destinations, `close-wait` is a socket leak, `time-wait` is connection churn.
3. **Inspect the stuck connection.** `ss -tnoi dst <peer>`. Read the timer first: `on` with retrans count above zero means data is not being acknowledged; `persist` means the peer advertised a zero window; `keepalive` means idle. Then `rto`, `backoff` and `lastrcv` tell you how long it has been stuck [@ss8].
4. **Check host-wide counters.** `nstat` prints kernel SNMP counters as increments since its previous run; `-a` gives absolute values and `-z` includes zeros [@nstat8]. `netstat -s` reads the same statistics on hosts without iproute2, though netstat itself is documented as mostly obsolete [@netstat8].

   ```
   nstat -az | grep -E 'TcpExtListen|TcpExtTCPSynRetrans|TcpExtTCPAbortOn|TcpOutRsts|TcpEstabResets|TcpAttemptFails|TcpExtTCPKeepAlive'
   ```

   `ListenOverflows`/`ListenDrops`: accept queue full, SYNs dropped. `TCPAbortOnClose`: local applications closing with unread data. `TCPAbortOnData`: abortive closes. `TCPAbortOnTimeout`: connections given up after a timer expired. `TcpEstabResets`: RSTs received on established connections. `TcpOutRsts`: RSTs this host tried to send [@linux-snmp-counter].
5. **Capture.** Capture on both ends if you can; a packet present on the sender and absent on the receiver locates the drop. Start with the flags filter above, then narrow to one 4-tuple. For a RST, ask whose address is the source and what segment preceded it. Method and tooling are in [packet capture and analysis](topic:packet-analysis).

## Related topics

- [Layered models and the journey of a packet](topic:packet-journey): what IP does and does not guarantee beneath TCP.
- [UDP](topic:udp): the same ports without connections, ordering or retransmission.
- [Ports, sockets and the connection tuple](topic:sockets-ports): listen queues, ephemeral ports and file descriptor limits; the operational side of TIME-WAIT.
- [Connection management, pooling and keep-alive](topic:connection-management): how pools and HTTP keep-alive meet half-open connections and idle timeouts.
- [Timeouts, retries and backoff](topic:timeouts-retries): choosing application deadlines given the kernel timers described here.
- [TLS](topic:tls): the handshake that runs after TCP's, and why connection setup cost compounds.
- [NAT](topic:nat): a common source of silently dropped idle connections.
- [Packet capture and analysis](topic:packet-analysis): reading traces in depth.

Defer: congestion control has its own topic, [TCP congestion control](topic:tcp-congestion-control). Listen queue internals, SYN cookies, `SO_LINGER`, `tcp_tw_reuse` and simultaneous open/close are in this topic's deep dive and can wait until you debug connection setup or teardown under load.
