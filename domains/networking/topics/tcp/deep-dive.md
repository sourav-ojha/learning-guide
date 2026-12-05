---
domain: networking
topic: tcp
type: deep-dive
title: Connection establishment and teardown internals
updated: 2026-11-30
references:
  - id: rfc9293
    title: "RFC 9293: Transmission Control Protocol (TCP)"
    url: https://www.rfc-editor.org/rfc/rfc9293
    org: IETF
    author: W. Eddy (Ed.)
    published: 2022-08
    accessed: 2026-11-30
    section: "3.3.2 State Machine Overview; 3.4.3 The TCP Quiet Time Concept; 3.5 Establishing a Connection; 3.5.2 Reset Generation; 3.6 Closing a Connection; 3.6.1 Half-Closed Connections"
    kind: spec
    anchors:
      - quote: "it MUST linger in the TIME-WAIT state for a time 2xMSL"
        supports: "The side that closes actively must stay in TIME-WAIT for 2xMSL"
      - quote: "For this specification the MSL is taken to be 2 minutes."
        supports: "RFC takes MSL as 2 minutes, so TIME-WAIT is four minutes"
      - quote: "SHOULD send a RST to show that data was lost"
        supports: "Close with pending or later-arriving data should provoke a RST (half-duplex close)"
      - quote: "a host is permitted to continue sending data in the open direction on a half-closed connection"
        supports: "A host is permitted to keep sending on a half-closed connection"
      - quote: "A TCP implementation MUST support simultaneous open attempts"
        supports: "Simultaneous open must be supported and yields one connection"
      - quote: "The side of a connection issuing a reset should enter the TIME-WAIT state"
        supports: "RFC says the side issuing a reset should enter TIME-WAIT"
      - quote: "All segment queues should be flushed."
        supports: "A TCP receiving a RST should flush its segment queues"
  - id: rfc4987
    title: "RFC 4987: TCP SYN Flooding Attacks and Common Mitigations"
    url: https://www.rfc-editor.org/rfc/rfc4987
    org: IETF
    author: W. Eddy
    published: 2007-08
    accessed: 2026-11-30
    section: "2 Attack Description; 3.6 SYN Cookies"
    kind: spec
    anchors:
      - quote: "from IP addresses (often spoofed) that will not generate replies to the SYN-ACKs that are produced"
        supports: "SYN flood uses spoofed SYNs whose SYN-ACKs get no reply, filling the backlog"
      - quote: "An example application where the first application- layer data is sent by the passive side is SMTP"
        supports: "Server-speaks-first protocols such as SMTP suffer when the handshake-completing ACK is lost under SYN cookies"
      - quote: "using 2 sequence number bits to represent 4 predefined common MSS values"
        supports: "Cookie schemes encode only a few predefined MSS values and are incompatible with some options"
      - quote: "leverages the bits of the Timestamp option in addition to the sequence number bits for encoding state"
        supports: "One implementation (FreeBSD) uses the Timestamp option bits, in addition to sequence number bits, to store cookie state"
      - quote: "it is possible to explicitly store state bits for things like send and receive window scales, SACK-allowed, and TCP-MD5-enabled"
        supports: "Window scale and SACK-allowed state can be stored this way because a typical SYN cookie has no room"
      - quote: "By keeping the backlog full of bogus half-opened connections, legitimate requests will be rejected"
        supports: "A SYN flood fills the backlog with bogus half-open entries until legitimate SYNs find no room"
  - id: rfc6191
    title: "RFC 6191: Reducing the TIME-WAIT State Using TCP Timestamps"
    url: https://www.rfc-editor.org/rfc/rfc6191
    org: IETF
    author: F. Gont
    published: 2011-04
    accessed: 2026-11-30
    section: "2 Improved Processing of Incoming Connection Requests"
    kind: spec
  - id: rfc1337
    title: "RFC 1337: TIME-WAIT Assassination Hazards in TCP"
    url: https://www.rfc-editor.org/rfc/rfc1337
    org: IETF
    author: R. Braden
    published: 1992-05
    accessed: 2026-11-30
    section: "1 Introduction"
    kind: spec
  - id: linux-listen2
    title: "listen(2) - Linux manual page"
    url: https://man7.org/linux/man-pages/man2/listen.2.html
    org: Linux man-pages project
    accessed: 2026-11-30
    section: "DESCRIPTION; NOTES"
    kind: official-docs
    anchors:
      - quote: "Since Linux 5.4, the default in this file is 4096; in earlier kernels, the default value is 128."
        supports: "somaxconn default 4096 since 5.4, 128 before"
      - quote: "When syncookies are enabled there is no logical maximum length and this setting is ignored."
        supports: "With SYN cookies enabled tcp_max_syn_backlog is ignored"
      - quote: "The behavior of the backlog argument on TCP sockets changed with Linux 2.2. Now it specifies the queue length for completely established sockets waiting to be accepted"
        supports: "backlog bounds the accept queue of established connections since Linux 2.2"
      - quote: "the client may receive an error with an indication of ECONNREFUSED"
        supports: "Queue-full outcome: ECONNREFUSED or request ignored and retried"
  - id: linux-tcp7
    title: "tcp(7) - Linux manual page"
    url: https://man7.org/linux/man-pages/man7/tcp.7.html
    org: Linux man-pages project
    accessed: 2026-11-30
    section: "tcp_abort_on_overflow, tcp_fin_timeout, tcp_max_syn_backlog, tcp_max_tw_buckets, tcp_rfc1337, tcp_syncookies, tcp_tw_recycle, tcp_tw_reuse; TCP_LINGER2"
    kind: official-docs
    anchors:
      - quote: "tcp_rfc1337 (Boolean; default: disabled; since Linux 2.2)"
        supports: "tcp_rfc1337 is off by default"
      - quote: "if a RST is received in TIME_WAIT state, we close the socket immediately"
        supports: "Without tcp_rfc1337 a RST in TIME-WAIT closes the socket at once"
      - quote: "strictly a violation of the TCP specification, but required to prevent denial-of-service attacks"
        supports: "The man page notes tcp_fin_timeout is strictly a violation of the TCP specification, but required to prevent denial-of-service attacks"
      - quote: "tcp_tw_recycle (Boolean; default: disabled; Linux 2.4 to Linux 4.11)"
        supports: "tcp_tw_recycle is listed for Linux 2.4 to 4.11 only"
      - quote: "Enabling this option is not recommended as the remote IP may not use monotonically increasing timestamps (devices behind NAT"
        supports: "tcp_tw_recycle not recommended because the remote IP may not use monotonically increasing timestamps, e.g. behind NAT"
      - quote: "tcp_tw_reuse (Boolean; default: disabled; since Linux 2.4.19/2.6)"
        supports: "tcp(7) describes tcp_tw_reuse as Boolean defaulting to disabled"
      - quote: "tcp_syncookies (integer; default: 1; since Linux 2.2)"
        supports: "tcp_syncookies defaults to 1"
      - quote: "tcp_tw_reuse (Boolean; default: disabled; since Linux 2.4.19/2.6)"
        supports: "tcp(7) describes tcp_tw_reuse as a Boolean that defaults to disabled"
      - quote: "This option can be used to override the system-wide setting in the file /proc/sys/net/ipv4/tcp_fin_timeout for this socket"
        supports: "TCP_LINGER2 overrides tcp_fin_timeout per socket"
  - id: linux-socket7
    title: "socket(7) - Linux manual page"
    url: https://man7.org/linux/man-pages/man7/socket.7.html
    org: Linux man-pages project
    accessed: 2026-11-30
    section: "SO_LINGER"
    kind: official-docs
  - id: linux-shutdown2
    title: "shutdown(2) - Linux manual page"
    url: https://man7.org/linux/man-pages/man2/shutdown.2.html
    org: Linux man-pages project
    accessed: 2026-11-30
    section: "DESCRIPTION"
    kind: official-docs
  - id: linux-connect2
    title: "connect(2) - Linux manual page"
    url: https://man7.org/linux/man-pages/man2/connect.2.html
    org: Linux man-pages project
    accessed: 2026-11-30
    section: "ERRORS (ETIMEDOUT)"
    kind: official-docs
    anchors:
      - quote: "the timeout may be very long when syncookies are enabled on the server"
        supports: "connect() timeouts may be very long when the server has syncookies enabled"
  - id: linux-tcp-opts-h
    title: "Linux v6.12 source: include/linux/tcp.h"
    url: https://raw.githubusercontent.com/torvalds/linux/v6.12/include/linux/tcp.h
    org: The Linux kernel
    accessed: 2026-11-30
    section: "tcp_clear_options()"
    kind: other
  - id: ss8
    title: "ss(8) - Linux manual page"
    url: https://man7.org/linux/man-pages/man8/ss.8.html
    org: iproute2
    accessed: 2026-11-30
    section: "STATE-FILTER"
    kind: official-docs
  - id: netstat8
    title: "netstat(8) - Linux manual page"
    url: https://man7.org/linux/man-pages/man8/netstat.8.html
    org: net-tools
    accessed: 2026-11-30
    section: "OUTPUT (Recv-Q, Send-Q)"
    kind: official-docs
  - id: linux-ip-sysctl
    title: "IP Sysctl - The Linux Kernel documentation"
    url: https://docs.kernel.org/networking/ip-sysctl.html
    org: The Linux kernel
    accessed: 2026-11-30
    section: "somaxconn; tcp_abort_on_overflow; tcp_fin_timeout; tcp_max_syn_backlog; tcp_max_tw_buckets; tcp_synack_retries; tcp_syncookies; tcp_tw_reuse; tcp_tw_reuse_delay"
    kind: official-docs
    anchors:
      - quote: "Defaults to 4096. (Was 128 before linux-5.4)"
        supports: "somaxconn defaults to 4096, was 128 before 5.4"
      - quote: "Enable this option _only_ if you are really sure that listening daemon cannot be tuned to accept connections faster."
        supports: "tcp_abort_on_overflow should be enabled only if the daemon cannot be tuned to accept faster"
      - quote: "A SYN_RECV request socket consumes about 304 bytes of memory."
        supports: "Each remembered SYN-RECV request costs about 304 bytes"
      - quote: "This is a per-listener limit."
        supports: "tcp_max_syn_backlog is per listener"
      - quote: "Default value is 5, which corresponds to 31seconds till the last retransmission"
        supports: "tcp_synack_retries default 5, last retransmission at 31 s"
      - quote: "the final timeout for a passive TCP connection will happen after 63seconds"
        supports: "SYN-RECV entry discarded at 63 s with the default tcp_synack_retries"
      - quote: "orphaned (no longer referenced by any application) connection will remain in the FIN_WAIT_2 state"
        supports: "tcp_fin_timeout applies to orphaned connections in FIN-WAIT-2"
      - quote: "If this number is exceeded time-wait socket is immediately destroyed and warning is printed."
        supports: "tcp_max_tw_buckets: beyond the cap, new TIME-WAIT sockets are destroyed with a warning"
      - quote: "you _must_ not lower the limit artificially"
        supports: "The documentation says the tcp_max_tw_buckets limit exists only to stop simple denial-of-service attacks and must not be lowered artificially"
      - quote: "It MUST NOT be used to help highly loaded servers to stand against legal connection rate."
        supports: "SYN cookies are a fallback for attacks, not a capacity feature"
      - quote: "Send out syncookies when the syn backlog queue of a socket overflows."
        supports: "tcp_syncookies=1 sends cookies when the SYN queue overflows"
      - quote: "2 - enable for loopback traffic only It should not be changed without advice/request of technical experts. Default: 2"
        supports: "The kernel documentation gives the tcp_tw_reuse default as 2 (loopback only) and warns against changing it without expert advice"
      - quote: "work correctly for the reused connection. Default: 1000 (milliseconds)"
        supports: "Newer kernels expose the one-second TIME-WAIT reuse wait as tcp_tw_reuse_delay (default 1000 ms)"
      - quote: "Number of times initial SYNs for an active TCP connection attempt will be retransmitted"
        supports: "A dropped SYN is retried: initial SYNs of an active TCP connection attempt are retransmitted"
      - quote: "with the current initial RTO of 1second"
        supports: "The SYN retransmission timer starts at an initial RTO of 1 second on Linux"
      - quote: "Cf. tcp_max_orphans Default: 60 seconds"
        supports: "tcp_fin_timeout defaults to 60 s, after which the orphan in FIN_WAIT_2 is discarded"
      - quote: "could otherwise wait forever for the remote to close its end of the connection"
        supports: "Without tcp_fin_timeout an orphan in FIN_WAIT_2 could wait forever for the peer to close"
  - id: linux-snmp-counter
    title: "SNMP counter - The Linux Kernel documentation"
    url: https://docs.kernel.org/networking/snmp_counter.html
    org: The Linux kernel
    accessed: 2026-11-30
    section: "TcpExtListenOverflows and TcpExtListenDrops; TCP abort; SYN cookies"
    kind: official-docs
  - id: linux-tcp-h
    title: "Linux v6.12 source: include/net/tcp.h"
    url: https://raw.githubusercontent.com/torvalds/linux/v6.12/include/net/tcp.h
    org: The Linux kernel
    accessed: 2026-11-30
    section: "TCP_TIMEWAIT_LEN, TCP_FIN_TIMEOUT, tcp_fin_time()"
    kind: other
    anchors:
      - quote: "#define TCP_TIMEWAIT_LEN (60*HZ)"
        supports: "Linux TIME-WAIT is a compile-time constant of 60 seconds"
  - id: linux-tcp-input
    title: "Linux v6.12 source: net/ipv4/tcp_input.c"
    url: https://raw.githubusercontent.com/torvalds/linux/v6.12/net/ipv4/tcp_input.c
    org: The Linux kernel
    accessed: 2026-11-30
    section: "tcp_conn_request(), tcp_syn_flood_action(), tcp_fin() comment"
    kind: other
    anchors:
      - quote: "(and thence onto LAST-ACK and finally, CLOSE, we never enter"
        supports: "Passive closer goes CLOSE-WAIT, LAST-ACK, closed and never enters TIME-WAIT"
      - quote: "Possible SYN flooding on port %pI4:%u"
        supports: "One-time kernel warning when the SYN-flood action triggers"
      - quote: "if (syncookies == 2 || inet_csk_reqsk_queue_is_full(sk)) {"
        supports: "SYN-flood action runs when tcp_syncookies is 2 or the request queue is full"
      - quote: "if (want_cookie && !tmp_opt.saw_tstamp) tcp_clear_options(&tmp_opt);"
        supports: "Cookie without a timestamp option clears the options parsed from the SYN"
      - quote: "Without syncookies last quarter of"
        supports: "Without cookies the last quarter of the backlog is kept for proven-alive peers"
  - id: linux-icsk-h
    title: "Linux v6.12 source: include/net/inet_connection_sock.h"
    url: https://raw.githubusercontent.com/torvalds/linux/v6.12/include/net/inet_connection_sock.h
    org: The Linux kernel
    accessed: 2026-11-30
    section: "inet_csk_reqsk_queue_is_full()"
    kind: other
  - id: linux-tcp-minisocks
    title: "Linux v6.12 source: net/ipv4/tcp_minisocks.c"
    url: https://raw.githubusercontent.com/torvalds/linux/v6.12/net/ipv4/tcp_minisocks.c
    org: The Linux kernel
    accessed: 2026-11-30
    section: "tcp_check_req() listen_overflow; tcp_timewait_state_process()"
    kind: other
    anchors:
      - quote: "if (!READ_ONCE(sock_net(sk)->ipv4.sysctl_tcp_abort_on_overflow)) { inet_rsk(req)->acked = 1; return NULL; }"
        supports: "With tcp_abort_on_overflow=0 an ACK arriving on a full accept queue is ignored and the request entry kept"
      - quote: "The only exception is new SYN. We accept it, if it is not old duplicate"
        supports: "TIME-WAIT accepts a new SYN that is not an old duplicate"
      - quote: "tw_snd_nxt + 65535 + 2;"
        supports: "New connection from TIME-WAIT SYN gets an ISN beyond the old sequence space"
  - id: linux-tcp-ipv4
    title: "Linux v6.12 source: net/ipv4/tcp_ipv4.c"
    url: https://raw.githubusercontent.com/torvalds/linux/v6.12/net/ipv4/tcp_ipv4.c
    org: The Linux kernel
    accessed: 2026-11-30
    section: "tcp_twsk_unique()"
    kind: other
    anchors:
      - quote: "With PAWS, it is safe from the viewpoint of data integrity."
        supports: "tcp_tw_reuse rationale: safe with PAWS"
      - quote: "u32 seq = tcptw->tw_snd_nxt + 65535 + 2;"
        supports: "Reused connection's write_seq starts above the old connection's sequence space"
      - quote: "if (ts_recent_stamp && (!twp || (reuse && time_after32(ktime_get_seconds(), ts_recent_stamp))))"
        supports: "Reuse requires a recorded peer timestamp, and with tcp_tw_reuse the current second must be later than the recorded one"
  - id: linux-inet-hashtables
    title: "Linux v6.12 source: net/ipv4/inet_hashtables.c"
    url: https://raw.githubusercontent.com/torvalds/linux/v6.12/net/ipv4/inet_hashtables.c
    org: The Linux kernel
    accessed: 2026-11-30
    section: "__inet_check_established(), inet_hash_connect()"
    kind: other
  - id: linux-tcp-c
    title: "Linux v6.12 source: net/ipv4/tcp.c"
    url: https://raw.githubusercontent.com/torvalds/linux/v6.12/net/ipv4/tcp.c
    org: The Linux kernel
    accessed: 2026-11-30
    section: "__tcp_close(), tcp_disconnect()"
    kind: other
  - id: node-net
    title: "Node.js v22 documentation: Net"
    url: https://nodejs.org/docs/latest-v22.x/api/net.html
    org: OpenJS Foundation
    accessed: 2026-11-30
    section: "server.listen(); socket.end(); socket.resetAndDestroy(); Event: 'end'"
    kind: official-docs
    anchors:
      - quote: "The default value of this parameter is 511 (not 512)."
        supports: "Node's default listen backlog is 511"
      - quote: "Half-closes the socket. i.e., it sends a FIN packet."
        supports: "socket.end() half-closes by sending a FIN"
      - quote: "By default ( allowHalfOpen is false ) the socket will send an end of transmission packet"
        supports: "allowHalfOpen=false: Node ends its writable side when the peer's FIN arrives"
      - quote: "once it has written out its pending write queue. However, if allowHalfOpen is set to true , the socket will not automatically end() its writable side"
        supports: "Pending writes are flushed before the end; with allowHalfOpen=true Node does not end() automatically"
      - quote: "Close the TCP connection by sending an RST packet and destroy the stream."
        supports: "resetAndDestroy() sends a RST"
---

## Scope

The guide covers the handshake and close as the RFC draws them, what RST, refused, timed out and reset mean, and why TIME-WAIT exists. This document adds what Linux actually does at each end of a connection's life: the two queues behind `listen()`, the overflow behaviours and SYN cookies, the uncommon simultaneous open and close paths, how long TIME-WAIT and FIN-WAIT-2 really last and which knobs do and do not change that, and the three ways a socket can be closed (graceful, half, abortive).

It is for when you are debugging connection setup under load (slow or failing connects to a healthy server), resets at close, or pressure to "tune away" TIME-WAIT. Kernel-source statements are from Linux v6.12 and are labelled as such; sysctl defaults are from the kernel documentation and may differ on older kernels or distribution builds. How applications should size backlogs, ephemeral port ranges and descriptor limits belongs to [ports, sockets and the connection tuple](topic:sockets-ports).

## The two queues behind listen()

A Linux listening socket keeps incoming connections in two stages. A SYN creates a small request entry and a SYN-ACK is sent; the connection is in SYN-RECV. When the client's final ACK arrives, the kernel creates the full socket and places it on the accept queue, where it waits for the application to call `accept()` [@linux-listen2].

```
          SYN                   final ACK               accept()
 client -------> [ SYN queue ] ----------> [ accept queue ] ------> app
                  SYN-RECV                  ESTABLISHED
        <------- SYN-ACK, retransmitted
                 tcp_synack_retries times

 bound by: listen backlog and              min(backlog, somaxconn)
           tcp_max_syn_backlog
 when full: SYN cookie, or drop SYN        drop SYN; ignore final ACK
                                           (or RST if
                                           tcp_abort_on_overflow)
```

The handshake completes in the kernel. A client can be fully connected, and can have sent its request, before the server process has called `accept()` or even been scheduled.

### Accept queue

Since Linux 2.2 the `backlog` argument to `listen()` is the length of the queue of completely established connections waiting to be accepted. It is silently capped at `net.core.somaxconn`, which defaults to 4096 since Linux 5.4 and was 128 before [@linux-listen2] [@linux-ip-sysctl]. Node passes 511 unless you give `server.listen()` a backlog [@node-net].

The queue fills when the application accepts more slowly than connections complete: an event loop blocked on synchronous work, a process stopped in a debugger, a container being CPU-throttled. What happens next, per the kernel documentation and source:

- **New SYNs are dropped** while the accept queue is full, and `TcpExtListenOverflows` and `TcpExtListenDrops` are incremented. This is the behaviour of kernel 4.10 and later [@linux-snmp-counter].
- **A final ACK that arrives when the queue is full is ignored** with the default `tcp_abort_on_overflow=0`: no socket is created and the request entry is kept, so a later segment from the client that carries the ACK can still complete the connection once there is room [@linux-tcp-minisocks]. The kernel documentation puts it as: if the overflow was due to a burst, the connection will recover [@linux-ip-sysctl].
- With `tcp_abort_on_overflow=1` the kernel instead answers that ACK with a RST. The documentation says to enable this only if the daemon truly cannot be made to accept faster, because it harms clients [@linux-ip-sysctl].

From the client the default behaviour is not an error but latency: a dropped SYN is retried after the client's SYN retransmission timer, 1 second initially on Linux [@linux-ip-sysctl], and only sustained overflow ends in `ETIMEDOUT`. In the ignored-ACK case the client already considers the connection established and may send its request into a connection the server has not yet created; the request sits unacknowledged until a retransmission lands when there is room. This is why a saturated Node process shows up at its callers as slow connects and stalled first bytes rather than refusals.

`listen(2)` allows either outcome: the client "may receive an error with an indication of ECONNREFUSED" or, where the protocol retransmits, the request may be ignored so a later attempt succeeds [@linux-listen2]. On Linux, refused requires `tcp_abort_on_overflow`.

To see the queue: `netstat(8)` documents that for listening sockets `Recv-Q` is the current accept queue and `Send-Q` is, in its words, "the maximum size of the syn backlog" [@netstat8]. `ss -ltn` prints the same two column names; that it fills them the same way is commonly reported but not stated in ss(8).

### SYN queue

Entries here are connections that have been sent a SYN-ACK and have not yet returned the ACK. `tcp_max_syn_backlog` is documented as the per-listener maximum number of such remembered requests; each costs about 304 bytes [@linux-ip-sysctl]. The man page adds that when SYN cookies are enabled there is no logical maximum and the setting is ignored [@linux-listen2].

The v6.12 source shows the listen backlog bounding this queue too. A SYN is first checked against "request queue length >= the socket's backlog"; if that is true, or if `tcp_syncookies` is 2, the kernel takes its SYN-flood action: send a cookie when cookies are enabled, otherwise drop the SYN [@linux-tcp-input] [@linux-icsk-h]. Separately, with cookies disabled, once the queue is within a quarter of `tcp_max_syn_backlog` of full, SYNs are dropped unless the peer is already known to be alive [@linux-tcp-input]. The practical consequence is that raising `tcp_max_syn_backlog` alone does little: the application's `listen()` backlog and `somaxconn` have to rise with it, which the documentation hints at by telling you to check `somaxconn` as well [@linux-ip-sysctl].

A request leaves the SYN queue when the ACK arrives or when SYN-ACK retransmissions run out. The default `tcp_synack_retries` of 5 means the last retransmission goes out at 31 seconds and the entry is discarded at 63 seconds [@linux-ip-sysctl]. A SYN flood exploits exactly this: spoofed SYNs whose ACK never comes hold entries until the SYN-ACK retries run out (63 seconds at the default above), and while the queue is full legitimate SYNs find no room [@rfc4987].

### SYN cookies

A SYN cookie removes the need to store anything for a half-open connection. The server encodes the essential state into the initial sequence number it sends in the SYN-ACK; when the handshake-completing ACK returns, its acknowledgement number lets the server validate it and reconstruct the connection [@rfc4987].

The price is information that does not fit in 32 bits. Common schemes encode only a few predefined MSS values and cannot represent options such as window scale or SACK unless extra bits are found elsewhere; the RFC describes one implementation that uses the timestamp option for this [@rfc4987]. In Linux v6.12, when the kernel answers with a cookie and the SYN carried no timestamp option, it clears the options parsed from that SYN, which resets the window-scale, SACK and timestamp flags [@linux-tcp-input] [@linux-tcp-opts-h]. Such a connection runs without window scaling or SACK for its lifetime.

There is a second cost. If the client's final ACK is lost, the cookie server has no stored entry to retransmit a SYN-ACK from (inference). Where the client speaks first, its data segment carries the ACK again (inference). Where the server speaks first, the passive side's application is never notified of the connection and never sends data, even though the initiator thinks it is established; the RFC's example is SMTP, where the server sends a "service ready" message [@rfc4987]. `connect(2)` notes the related client-side symptom that timeouts may be very long when the server has syncookies enabled [@linux-connect2].

Linux settings: `tcp_syncookies=1` (the default) sends cookies only when a listener's SYN queue overflows; `2` sends them unconditionally, intended for testing; `0` disables them [@linux-tcp7] [@linux-ip-sysctl]. When the mechanism triggers, the kernel logs a one-time "Possible SYN flooding on port ... Sending cookies" message per listener and counts `TCPReqQFullDoCookies` (or `TCPReqQFullDrop` when cookies are off) [@linux-tcp-input]; `TcpExtSyncookiesSent` counts cookies issued [@linux-snmp-counter].

The kernel documentation is blunt that cookies are a fallback for attacks, not a capacity feature: if the warning appears under legitimate load, the server is misconfigured and the queue limits should be tuned instead [@linux-ip-sysctl]. Read that log line on a non-attacked host as "backlog too small or application not accepting fast enough".

## Simultaneous open and simultaneous close

The state machine has paths that the client/server picture hides.

**Simultaneous open.** If two endpoints each send a SYN to the other's exact address and port before either has seen the other's SYN, each receives a bare SYN while in SYN-SENT. Each moves to SYN-RECEIVED, replies with SYN-ACK, and becomes ESTABLISHED on receiving the other's SYN-ACK. The result is one connection, not two [@rfc9293].

```
 A                                       B
 SYN-SENT      --- SYN seq=100 --->
               <--- SYN seq=300 ---      SYN-SENT
 SYN-RECEIVED  --- SYN,ACK ack=301 -->
               <-- SYN,ACK ack=101 ---   SYN-RECEIVED
 ESTABLISHED                             ESTABLISHED
```

Each side must target the other's exact source port, so ordinary client/server code with ephemeral ports does not produce it. It matters mainly as the explanation when a capture shows a SYN answered by a bare SYN.

**Simultaneous close.** If both applications close before either FIN arrives, each side is in FIN-WAIT-1 when it receives the other's FIN. Each ACKs it and moves to CLOSING, then to TIME-WAIT when its own FIN is acknowledged [@rfc9293]. Both ends therefore hold TIME-WAIT. It can happen whenever a client and a server give up on an idle connection at about the same moment. `closing` is one of the states `ss` can filter on [@ss8].

A related shortcut the RFC notes: a side in FIN-WAIT-1 that receives a segment carrying both the peer's FIN and the ACK of its own FIN goes straight to TIME-WAIT, skipping FIN-WAIT-2 [@rfc9293]. That is the three-segment close in the guide's example trace.

## How long TIME-WAIT lasts

**The specification.** The side that closes first must stay in TIME-WAIT for 2×MSL, and the RFC takes MSL to be 2 minutes, so four minutes [@rfc9293]. The state does two jobs: it keeps enough state to re-acknowledge the peer's FIN if the final ACK was lost, and it keeps the 4-tuple out of use until delayed segments from the old connection have expired, so they cannot be mistaken for data on a new connection with the same addresses and ports [@rfc9293] [@rfc1337].

**Linux.** The duration is the compile-time constant `TCP_TIMEWAIT_LEN`, 60 seconds [@linux-tcp-h]. No sysctl changes it. In particular `tcp_fin_timeout` does not, despite frequent claims: the kernel documentation defines that setting as how long an orphaned connection may remain in FIN-WAIT-2 [@linux-ip-sysctl].

Only the active closer pays. A kernel comment on FIN processing spells it out: a socket that receives a FIN while ESTABLISHED goes to CLOSE-WAIT, then LAST-ACK, then closed, and never enters TIME-WAIT [@linux-tcp-input].

**Limits.** `tcp_max_tw_buckets` caps the number of TIME-WAIT sockets system-wide; beyond it new ones are destroyed immediately with a warning. The documentation says the limit exists only to stop simple denial-of-service attacks and must not be lowered artificially [@linux-ip-sysctl]. A TIME-WAIT entry is not a full socket: ss(8) groups `time-wait` with `syn-recv` as states "maintained as minisockets" [@ss8].

**RST in TIME-WAIT.** RFC 1337 describes how an old duplicate segment can provoke a RST that terminates TIME-WAIT early, defeating its protection ("TIME-WAIT assassination") [@rfc1337]. Linux's `tcp_rfc1337` is off by default, in which case a RST received in TIME-WAIT closes the socket immediately [@linux-tcp7].

### Reusing a tuple that is in TIME-WAIT

The problem TIME-WAIT causes is on clients: a host that opens and closes many connections to one destination address and port can have every usable local port tied up in TIME-WAIT. The standard offers two escapes, both of which Linux implements.

**Server side: accept a new SYN in TIME-WAIT.** RFC 9293 allows a host to accept a SYN for a tuple in TIME-WAIT if it picks its own new ISN above the highest sequence number it used on the old connection, and recommends the RFC 6191 refinement, which adds tests on the incoming SYN: accept if its timestamp, or failing that its sequence number, is beyond what the old connection last saw [@rfc9293] [@rfc6191]. Linux's TIME-WAIT processing applies both tests and, if the SYN passes, starts the new connection with an ISN beyond the old one's sequence space [@linux-tcp-minisocks].

**Client side: `tcp_tw_reuse`.** When `connect()` picks a local port and finds the resulting 4-tuple occupied by a TIME-WAIT socket, this setting lets the kernel take the tuple over [@linux-inet-hashtables]. The v6.12 code requires that the old connection recorded a peer timestamp and that the clock has since moved to a later second, then seeds the new connection's sequence number above the old one's; its comment gives the rationale that with PAWS (timestamp-based rejection of old segments) this is safe for data integrity [@linux-tcp-ipv4].

- Values: 0 disabled, 1 enabled globally, 2 enabled for loopback only. The kernel documentation gives the default as 2 and warns against changing it without expert advice [@linux-ip-sysctl]. `tcp(7)` still describes it as a Boolean that defaults to disabled, so check `sysctl net.ipv4.tcp_tw_reuse` on the kernel in question [@linux-tcp7].
- It is consulted only on the `connect()` path, and it cannot apply when the old connection did not use TCP timestamps, since the test needs a recorded peer timestamp [@linux-inet-hashtables] [@linux-tcp-ipv4].
- Newer kernels expose the one-second wait as `tcp_tw_reuse_delay` (default 1000 ms) [@linux-ip-sysctl].

`tcp_tw_recycle`, which older tuning guides recommend, is gone: the man page lists it for Linux 2.4 through 4.11 only and says enabling it was not recommended because the remote IP may not use monotonically increasing timestamps [@linux-tcp7]. That is the situation behind any NAT, where many hosts with different clocks share one address.

Before reaching for any of this, reuse connections. A pool that keeps connections open creates no TIME-WAIT entries at all ([connection management](topic:connection-management)).

## Three ways to close

### Graceful: close() with nothing unread

`close()` on a socket with no unread received data sends a FIN after any queued outgoing data and returns immediately; the kernel finishes the exchange in the background [@linux-tcp-c] [@linux-socket7]. The socket is now an orphan: no file descriptor refers to it, but the kernel must still retransmit unacknowledged data and the FIN, and wait for the peer's FIN.

If the peer ACKs the FIN and then never closes its side, the orphan would sit in FIN-WAIT-2 forever. Linux breaks that deadlock with `tcp_fin_timeout` (default 60 s), after which the orphan is discarded; `TCP_LINGER2` overrides it per socket [@linux-ip-sysctl] [@linux-tcp7]. The man page notes this is strictly a violation of the TCP specification, but required to prevent denial-of-service attacks [@linux-tcp7]. The timeout applies only to orphans: a socket the application still holds may stay in FIN-WAIT-2 indefinitely, which is the legitimate half-closed state [@linux-ip-sysctl].

`close()` is a full close of both directions as far as the application is concerned. RFC 9293 calls this a "half-duplex" close and says that if data is still pending, or arrives after the close, the implementation should send a RST to show that data was lost [@rfc9293]. Linux does exactly that, which leads to the abortive cases below.

### Half-close: shutdown(SHUT_WR)

`shutdown(fd, SHUT_WR)` disallows further transmissions while leaving reception open [@linux-shutdown2]. The peer sees end-of-stream, but the local application keeps reading, so everything the peer sends afterwards is still delivered. This is TCP's "I am done sending, give me the rest" signal, and the standard says a host is permitted to keep sending in the open direction on a half-closed connection [@rfc9293].

Node's `socket.end()` is the equivalent: the documentation describes it as half-closing the socket by sending a FIN, after which the other side may still send data [@node-net]. What happens when the *peer* half-closes is governed by `allowHalfOpen`. With the default `false`, Node responds to the peer's FIN by ending its own side once pending writes flush; with `true`, the socket stays writable until you call `end()` yourself [@node-net]. (Node's option name says half-open; the TCP term for this state is half-closed.)

Half-close is the correct way to finish a protocol where the sender must know everything was received: send, `shutdown(SHUT_WR)`, then read until end-of-stream. Calling `close()` directly risks the RST path if the peer has sent anything you did not read.

### Abortive: RST

Linux sends a RST instead of a FIN in two close-time situations [@linux-tcp-c] [@linux-snmp-counter]:

| Trigger | Counter | Notes |
|---|---|---|
| `close()` while received data is still unread | `TcpExtTCPAbortOnClose` | Checked first; applies regardless of linger settings |
| `close()` with `SO_LINGER` enabled and a zero timeout | `TcpExtTCPAbortOnData` | The deliberate abortive close |

The first is the accidental one and a common source of `ECONNRESET` at the other end. A server that writes a response and closes without consuming the rest of the request (an early 4xx to a large upload, say) leaves unread bytes in its receive buffer; the close becomes a RST, and RFC 9293 says a TCP that receives a RST should flush its segment queues [@rfc9293], so the client can lose response bytes it had not yet read. The fix is at the application layer: drain or half-close before closing.

The second is requested with `SO_LINGER`. Its `struct linger` has an on/off flag and a timeout in seconds [@linux-socket7]:

| `l_onoff` | `l_linger` | `close()` behaviour |
|---|---|---|
| 0 | any | Default. Returns at once; kernel delivers queued data and FIN in the background [@linux-socket7] |
| 1 | > 0 | Blocks until queued data is sent or the timeout expires [@linux-socket7] |
| 1 | 0 | Sends RST immediately; unsent data is discarded [@linux-snmp-counter] |

In the zero-timeout case the kernel calls its disconnect routine, which moves the socket straight to closed and emits the reset [@linux-tcp-c]. No FIN exchange happens and no TIME-WAIT entry is created. RFC 9293 says the side issuing a reset should enter TIME-WAIT [@rfc9293]; this code path does not.

Node exposes the abortive close as `socket.resetAndDestroy()`, documented as closing the connection by sending a RST [@node-net].

When an abortive close is justified: the connection is already known to be broken or hostile, or a test harness must recycle tuples quickly. When it is not: as a routine way to avoid TIME-WAIT. The peer cannot distinguish it from a crash, and any data in flight in either direction is lost without notice to the sender.

## What to check

| Question | Where to look |
|---|---|
| Is the accept queue overflowing? | `nstat -az TcpExtListenOverflows TcpExtListenDrops` [@linux-snmp-counter] |
| Are cookies being sent? | Kernel log "Possible SYN flooding"; `TcpExtSyncookiesSent` [@linux-tcp-input] [@linux-snmp-counter] |
| How full is the accept queue now? | `netstat -ltn` `Recv-Q` on the listener; compare with the backlog and `sysctl net.core.somaxconn` [@netstat8] [@linux-listen2] |
| Is this host closing with unread data? | `TcpExtTCPAbortOnClose` [@linux-snmp-counter] |
| Is something using zero linger? | `TcpExtTCPAbortOnData` [@linux-snmp-counter] |
| Are orphans waiting in FIN-WAIT-2? | `ss -tan state fin-wait-2`; `sysctl net.ipv4.tcp_fin_timeout` [@ss8] [@linux-ip-sysctl] |
| Is TIME-WAIT reuse active? | `sysctl net.ipv4.tcp_tw_reuse net.ipv4.tcp_timestamps` [@linux-ip-sysctl] |
