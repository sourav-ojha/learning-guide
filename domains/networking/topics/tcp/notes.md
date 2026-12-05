---
domain: networking
topic: tcp
type: notes
title: TCP
updated: 2026-11-30
word_budget: 900
references:
  - id: rfc9293
    title: "RFC 9293: Transmission Control Protocol (TCP)"
    url: https://www.rfc-editor.org/rfc/rfc9293
    org: IETF
    author: W. Eddy (Ed.)
    published: 2022-08
    accessed: 2026-11-30
    section: "3.4 Sequence Numbers; 3.5 Establishing a Connection; 3.5.2 Reset Generation; 3.6 Closing a Connection; 3.7.4 Nagle Algorithm; 3.8.4 TCP Keep-Alives; 3.8.6 Managing the Window"
    kind: spec
    anchors:
      - quote: "MUST default to no less than two hours"
        supports: "Keepalive idle interval defaults to no less than two hours"
      - quote: "the delay MUST be less than 0.5 seconds"
        supports: "Delayed ACK must be under 500 ms"
      - quote: "the sending TCP peer MUST allow the connection to stay open"
        supports: "Zero window: while the receiver keeps ACKing the probes the sender must keep the connection open"
      - quote: "SHOULD increase exponentially the interval between successive probes"
        supports: "Zero window: the sender probes with exponentially increasing intervals (backoff)"
  - id: rfc6298
    title: "RFC 6298: Computing TCP's Retransmission Timer"
    url: https://www.rfc-editor.org/rfc/rfc6298
    org: IETF
    author: V. Paxson, M. Allman, J. Chu, M. Sargent
    published: 2011-06
    accessed: 2026-11-30
    section: "2 The Basic Algorithm; 5 Managing the RTO Timer"
    kind: spec
    anchors:
      - quote: "A maximum value MAY be placed on RTO provided it is at least 60 seconds"
        supports: "RTO maximum at least 60 s"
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
        supports: "3 duplicate ACKs trigger fast retransmit"
  - id: rfc2018
    title: "RFC 2018: TCP Selective Acknowledgment Options"
    url: https://www.rfc-editor.org/rfc/rfc2018
    org: IETF
    author: M. Mathis, J. Mahdavi, S. Floyd, A. Romanow
    published: 1996-10
    accessed: 2026-11-30
    section: "3 Sack Option Format"
    kind: spec
    anchors:
      - quote: "can specify a maximum of 4 blocks"
        supports: "SACK option holds at most 4 blocks"
      - quote: "thus a maximum of 3 SACK blocks will be allowed in this case"
        supports: "With the Timestamp option in use, at most 3 SACK blocks"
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
        supports: "Window scale max shift 14, 1 GiB"
      - quote: "This option is sent only in a <SYN> segment"
        supports: "The Window Scale option is sent only in a SYN segment"
  - id: linux-tcp7
    title: "tcp(7) - Linux manual page"
    url: https://man7.org/linux/man-pages/man7/tcp.7.html
    org: Linux man-pages project
    accessed: 2026-11-30
    section: "/proc interfaces; Socket options"
    kind: official-docs
    anchors:
      - quote: "retrying for up to approximately 127 seconds"
        supports: "Linux tcp_syn_retries 6: connect gives up after roughly 127 s per the man page"
      - quote: "tcp_keepalive_time (integer; default: 7200; since Linux 2.2)"
        supports: "Linux keepalive idle default is 7200 s"
      - quote: "tcp_keepalive_intvl (integer; default: 75; since Linux 2.4)"
        supports: "Linux keepalive probe interval default is 75 s"
      - quote: "tcp_keepalive_probes (integer; default: 9; since Linux 2.2)"
        supports: "Linux keepalive probes default is 9"
  - id: linux-ip-sysctl
    title: "IP Sysctl - The Linux Kernel documentation"
    url: https://docs.kernel.org/networking/ip-sysctl.html
    org: The Linux kernel
    accessed: 2026-11-30
    section: "TCP variables"
    kind: official-docs
    anchors:
      - quote: "yields a hypothetical timeout of 924.6 seconds and is a lower bound for the effective timeout"
        supports: "Linux 15: unacknowledged retransmissions give a hypothetical timeout of 924.6 s, a lower bound for the effective timeout"
      - quote: "Possible Values: 1000 - 120,000 Default: 120,000"
        supports: "Linux tcp_rto_max_ms default is 120,000 ms (120 s maximum RTO)"
      - quote: "Possible Values: 1 - INT_MAX Default: 200000"
        supports: "Linux tcp_rto_min_us default is 200000 microseconds (200 ms minimum RTO)"
      - quote: "With this the final timeout for an active TCP connection attempt will happen after 131seconds"
        supports: "Linux connect gives up after 131 s with tcp_syn_retries 6, per current kernel docs"
      - quote: "This value influences the timeout of an alive TCP connection, when RTO retransmissions remain unacknowledged"
        supports: "TCP only learns the peer died when you send, and then only after retransmission gives up, minutes later by default"
  - id: linux-snmp-counter
    title: "SNMP counter - The Linux Kernel documentation"
    url: https://docs.kernel.org/networking/snmp_counter.html
    org: The Linux kernel
    accessed: 2026-11-30
    section: "TCP abort"
    kind: official-docs
  - id: linux-tcp-h
    title: "Linux v6.12 source: include/net/tcp.h"
    url: https://raw.githubusercontent.com/torvalds/linux/v6.12/include/net/tcp.h
    org: The Linux kernel
    accessed: 2026-11-30
    section: "TCP_TIMEWAIT_LEN, TCP_DELACK_MIN, TCP_DELACK_MAX"
    kind: other
    anchors:
      - quote: "#define TCP_TIMEWAIT_LEN (60*HZ)"
        supports: "Linux TIME-WAIT is 60 s"
      - quote: "#define TCP_DELACK_MAX ((unsigned)(HZ/5))"
        supports: "Linux delayed-ACK maximum is HZ/5, 200 ms"
      - quote: "#define TCP_DELACK_MIN ((unsigned)(HZ/25))"
        supports: "Linux delayed-ACK minimum is HZ/25, 40 ms (when HZ >= 100)"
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
  - id: node-net
    title: "Node.js v22 documentation: Net"
    url: https://nodejs.org/docs/latest-v22.x/api/net.html
    org: OpenJS Foundation
    accessed: 2026-11-30
    section: "socket.setKeepAlive(); socket.setNoDelay(); socket.setTimeout()"
    kind: official-docs
    anchors:
      - quote: "TCP_KEEPIDLE=initialDelay TCP_KEEPCNT=10 TCP_KEEPINTVL=1"
        supports: "setKeepAlive sets 10 probes at 1 s interval"
      - quote: "When an idle timeout is triggered the socket will receive a 'timeout' event but the connection will not be severed."
        supports: "setTimeout only emits 'timeout'; it does not close the socket"
      - quote: "noDelay <boolean> If set to true , it disables the use of Nagle's algorithm immediately after the socket is established. Default: false ."
        supports: "net.Socket noDelay option defaults to false, so Nagle stays on"
  - id: node-http
    title: "Node.js v22 documentation: HTTP"
    url: https://nodejs.org/docs/latest-v22.x/api/http.html
    org: OpenJS Foundation
    accessed: 2026-11-30
    section: "http.createServer() options (noDelay)"
    kind: official-docs
    anchors:
      - quote: "v18.0.0 The noDelay option now defaults to true"
        supports: "Node HTTP server Nagle off since v18"
---

## Core ideas

- TCP is a reliable, ordered **byte stream**, not messages. Bytes are numbered; ACKs are cumulative ("I have everything before X") [@rfc9293].
- Setup is SYN, SYN-ACK, ACK; teardown is a FIN and an ACK per direction [@rfc9293].
- Reliability is retransmission, triggered by a timer (RTO) or by duplicate ACKs [@rfc6298] [@rfc5681].
- Flow control is the receiver's advertised window. A reader that stops reading stalls the sender without any error [@rfc9293].
- Three signals, three errors: RST on SYN is refused, RST later is reset, silence is timed out [@linux-tcp-input] [@linux-connect2].
- TCP sends nothing on an idle connection, so it cannot notice a dead peer until it transmits [@rfc9293].

## Key mechanisms

| Mechanism | How it works |
|---|---|
| Handshake | Each side sends a SYN carrying its initial sequence number; each SYN is ACKed. SYN and FIN consume one sequence number each [@rfc9293] |
| Close | FIN means "no more data from me". The receiver sits in CLOSE-WAIT until its application closes; the first closer ends in TIME-WAIT [@rfc9293] |
| RTO | `SRTT + max(G, 4*RTTVAR)`; doubles on every expiry [@rfc6298] |
| Fast retransmit | 3 duplicate ACKs retransmit the missing segment without waiting for RTO [@rfc5681] |
| SACK | Receiver reports non-contiguous blocks it holds so only the holes are resent [@rfc2018] |
| Zero window | Receiver buffer full; sender probes with backoff and must keep the connection open while probes are ACKed [@rfc9293] |
| RST | Sent for a segment matching no connection (including a SYN to a closed port), or on application abort [@rfc9293] |
| Keepalive | Optional probe on idle connections; off unless the socket asks for it [@rfc9293] |
| Nagle | Hold small writes while earlier data is unacknowledged [@rfc9293] |
| Delayed ACK | Receiver waits briefly before ACKing; with Nagle it stalls write-write-read exchanges [@rfc9293] |

RST seen by Linux applications [@linux-tcp-input]:

| Socket state | errno |
|---|---|
| SYN-SENT | `ECONNREFUSED` |
| CLOSE-WAIT | `EPIPE` |
| otherwise | `ECONNRESET` |

## Facts worth remembering

- MSL is taken as 2 minutes; TIME-WAIT is 2×MSL per the RFC [@rfc9293]. Linux holds TIME-WAIT for a fixed 60 s [@linux-tcp-h].
- Initial RTO 1 s; RFC minimum 1 s, maximum at least 60 s [@rfc6298]. Linux defaults: minimum 200 ms, maximum 120 s [@linux-ip-sysctl].
- Window field is 16 bits; window scale shift is at most 14, giving a 1 GiB maximum window. The option is sent only on SYN segments [@rfc7323].
- A SACK option holds at most 4 blocks, 3 when timestamps are in use [@rfc2018].
- Delayed ACK must be under 500 ms [@rfc9293]. Linux: 40 ms minimum, 200 ms maximum [@linux-tcp-h].
- Keepalive per RFC: default off, idle interval default no less than 2 hours [@rfc9293]. Linux: 7200 s idle, 75 s interval, 9 probes [@linux-tcp7]. Node `setKeepAlive(true, ms)`: 10 probes, 1 s apart [@node-net].
- Linux `tcp_syn_retries` 6: connect gives up after roughly 127 s per the man page [@linux-tcp7], 131 s per current kernel docs [@linux-ip-sysctl].
- Linux `tcp_retries2` 15: unacknowledged retransmissions give a hypothetical timeout of 924.6 s, a lower bound for the effective timeout [@linux-ip-sysctl].
- Node's HTTP server disables Nagle by default since v18; plain `net` sockets keep it on unless `noDelay` is set [@node-http] [@node-net].

## Common misconceptions

- **"An ACK means the application got it."** It means the peer's kernel buffered it.
- **"One write is one read."** There are no message boundaries; segments are split and merged freely [@rfc9293].
- **"Connection refused means a firewall."** Refused means a RST came back, normally because nothing listens on the port [@rfc9293]. A firewall that drops packets produces a timeout.
- **"ECONNRESET means the network dropped the connection."** Some host sent a RST: the peer aborted, the peer closed with unread data, or it no longer has state for the connection [@linux-snmp-counter] [@rfc9293].
- **"TCP will tell me when the peer dies."** Only when you send, and then only after retransmission gives up, minutes later by default [@linux-ip-sysctl].
- **"TCP keepalive is HTTP keep-alive."** The first is a kernel liveness probe; the second is connection reuse ([connection management](topic:connection-management)).
- **"`socket.setTimeout()` closes the socket."** It only emits `'timeout'` [@node-net].

## Practical implications

- Set connect and request deadlines; kernel defaults are minutes ([timeouts and retries](topic:timeouts-retries)).
- Use short-interval keepalive or application heartbeats on long-lived connections that cross NATs and load balancers ([NAT](topic:nat)).
- A pooled idle connection can fail on first use with `ECONNRESET`; pools must validate or retry safely.
- Send each protocol message in one write, and set `TCP_NODELAY` for request/response traffic.
- Sockets piling up in `close-wait`: your code is not closing. In `syn-sent`: destination not answering. In `time-wait`: connection churn.
- A stall with no error is a zero window or retransmission backoff; `ss -tnoi` shows which timer runs.

## Terminology

| Term | Meaning |
|---|---|
| ISN | Initial sequence number chosen at connection start |
| MSL | Maximum segment lifetime; the RFC assumes 2 minutes |
| Zero-window probe | Sender's periodic test of a closed window |
| Half-open | One end has lost the connection state, the other has not |
| Half-closed | One direction closed with FIN, the other still open |
| TIME-WAIT | Final state of the active closer, lasting 2×MSL |
| Abortive close | Ending a connection with RST instead of FIN |
