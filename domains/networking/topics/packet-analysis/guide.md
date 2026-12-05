---
domain: networking
topic: packet-analysis
type: guide
title: Packet capture and analysis
updated: 2026-12-02
references:
  - id: tcpdump-man
    title: "tcpdump(1) man page"
    url: https://www.tcpdump.org/manpages/tcpdump.1.html
    org: tcpdump.org
    accessed: 2026-12-02
    section: "Description; Options (-n, -i, -s, -w, -c, -C, -G, -W, -Z); Examples"
    kind: official-docs
    anchors:
      - quote: "rather than the default of 262144 bytes"
        supports: "Default snap length is 262144 bytes"
      - quote: "dropped, due to a lack of buffer space, by the packet capture mechanism in the OS"
        supports: ""dropped by kernel" counts packets lost for lack of buffer space"
      - quote: "The default unit of file_size is millions of bytes (1,000,000 bytes, not 1,048,576 bytes)"
        supports: "-C default unit is millions of bytes"
      - quote: "If no time format is specified, each new file will overwrite the previous"
        supports: "-G needs a strftime name or files overwrite"
      - quote: "captures packets from all regular"
        supports: "-i any captures all regular interfaces"
      - quote: "will not be done in promiscuous mode"
        supports: "any pseudo-interface is not promiscuous"
  - id: pcap-filter
    title: "pcap-filter(7) man page"
    url: https://www.tcpdump.org/manpages/pcap-filter.7.html
    org: tcpdump.org
    accessed: 2026-12-02
    section: "Primitives; Logical operators"
    kind: official-docs
    anchors:
      - quote: "this also implies that the packet is the first fragment or is not fragmented"
        supports: "IPv4 port match applies only to unfragmented packets or the first fragment"
      - quote: "usually a better fit for use cases that require the value to be strictly one of the 33 CIDR masks"
        supports: "net a.b.c.d/len is usually the better fit for CIDR prefixes"
  - id: wireshark-tcp-analysis
    title: "Wireshark User's Guide: TCP Analysis"
    url: https://www.wireshark.org/docs/wsug_html_chunked/ChAdvTCPAnalysis.html
    org: Wireshark Foundation
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "which tells the sender to pause its transmission"
        supports: "Zero window tells the sender to pause"
      - quote: "in most cases this indicates a performance or capacity problem on the receiving end"
        supports: "Zero window is usually a receiver performance or capacity problem"
      - quote: "Set when the current sequence number is greater than the next expected sequence number"
        supports: "Previous segment not captured definition"
      - quote: "our segment size exceeds the window size in the reverse direction"
        supports: "Window full definition"
      - quote: "Analysis is done once for each TCP packet when a capture file is first opened"
        supports: "Analysis runs per packet as the file opens"
  - id: wireshark-tls
    title: "Wireshark Wiki: TLS"
    url: https://wiki.wireshark.org/TLS
    org: Wireshark Foundation
    accessed: 2026-12-02
    section: "Decryption"
    kind: official-docs
    anchors:
      - quote: "The cipher suite selected by the server is not using (EC)DHE"
        supports: "RSA private key method works only for non-(EC)DHE suites"
      - quote: "The key log file is generally recommended since it works in all cases"
        supports: "Key log file preferred because it works in all cases"
      - quote: "It does not work with TLS 1.3"
        supports: "RSA private key method does not work with TLS 1.3"
  - id: rfc9293
    title: "RFC 9293: Transmission Control Protocol (TCP)"
    url: https://www.rfc-editor.org/rfc/rfc9293
    org: IETF
    author: W. Eddy (Ed.)
    published: 2022-08
    accessed: 2026-12-02
    section: "3.5.2 Reset Generation; 3.8.1 Retransmission Timeout; 3.8.6.1 Zero-Window Probing"
    kind: spec
    anchors:
      - quote: "then a reset is sent in response to any incoming segment except another reset"
        supports: "From CLOSED a reset answers any non-RST segment"
      - quote: "SHOULD send the first zero-window probe when a zero window has existed for the retransmission timeout period"
        supports: "First zero-window probe is a SHOULD at one RTO"
      - quote: "SHOULD increase exponentially the interval between successive probes"
        supports: "Probe interval SHOULD grow exponentially"
      - quote: "the retransmission timeout (RTO) must be dynamically determined"
        supports: "RTO is computed dynamically"
---

## Why it matters

Application logs say a request timed out. They cannot say whether the SYN never left, the SYN-ACK never returned, the receiver stopped reading, or a middlebox sent a reset. A packet trace can. It is the arbiter in disputes between "the network is slow" and "the app is slow", and it is the tool of last resort when TLS or TCP behaves unexpectedly.

## The 80/20

- **Capture narrow and bounded.** A filter, a packet or size limit, no name resolution.
- **Where you capture decides what you can prove.** A trace shows only what reached that interface; absence there says nothing about elsewhere.
- **Read the handshake first.** SYN, SYN-ACK, ACK with timestamps gives round-trip time and shows which side is silent.
- **Four patterns explain most TCP trouble:** retransmissions, resets, zero window, and gaps in the capture itself.
- **TLS payload needs secrets from an endpoint**, via a key log file.

Defer: custom BPF byte offsets, `tshark` scripting, congestion-control analysis (see [TCP congestion control](topic:tcp-congestion-control)).

## How it works

### Capturing

tcpdump takes a filter expression in pcap-filter syntax [@tcpdump-man]. Primitives are `host`, `net` (CIDR `net a.b.c.d/len` recommended), `port`, `portrange`, `tcp`, `udp`, `icmp`, qualifiers `src` and `dst`, and operators `and`, `or`, `not` [@pcap-filter]. A port match on IPv4 applies only to unfragmented packets or the first fragment [@pcap-filter]. Option effects that matter on a production host [@tcpdump-man]:

| Option | Effect |
|---|---|
| `-n` | No name resolution |
| `-i eth0` / `-i any` | One interface / all regular interfaces, `any` without promiscuous mode |
| `-s N` | Snap length; default 262144 bytes |
| `-w file` | Write raw packets for later analysis |
| `-c N` | Stop after N packets |
| `-C size`, `-W n` | Rotate files by size, keep at most n |
| `-G secs` | Rotate by time; use a strftime name or files overwrite |
| `-Z user` | Drop root after opening the device |

At exit tcpdump reports packets "dropped by kernel" for lack of buffer space [@tcpdump-man]. A non-zero count means the trace is incomplete, which matters before concluding "no packet was sent".

### Choosing the capture point (practice)

```
client --- [A] --- LB/NAT --- [B] --- server
```

Capture at A and at B for the same flow. Packet seen at A, missing at B: lost or filtered between. Seen at B and the reply missing at A: lost on return. Addresses differing between A and B reveal NAT or proxying. Clock differences between hosts limit one-way delay claims.

### Reading TCP

- **Handshake:** SYN, SYN-ACK, ACK. Repeated SYNs with no SYN-ACK means the server or path is silent.
- **Reset:** RST is sent when a segment arrives that is not for the current connection; a segment hitting a CLOSED port gets one, unless it is itself a RST [@rfc9293]. A RST after data on an established flow from a middlebox needs the source and TTL examined (practice).
- **Retransmission:** TCP resends using a dynamically computed retransmission timeout [@rfc9293]. Wireshark marks resent sequence space as retransmission, and a retransmission inferred from duplicate ACKs as fast retransmission [@wireshark-tcp-analysis]. Dup ACK is a zero-length repeat ACK [@wireshark-tcp-analysis].
- **Zero window:** the receiver advertises no space; the sender must probe, first after the retransmission timeout then at exponentially increasing intervals [@rfc9293]. Wireshark labels the probe and its ACK [@wireshark-tcp-analysis]. Often an application not draining its socket [@wireshark-tcp-analysis].
- **Window full:** the sender has filled the last advertised window [@wireshark-tcp-analysis].
- **Previous segment not captured:** the sequence is ahead of expected, i.e. the capture missed data [@wireshark-tcp-analysis]. Check kernel drops before blaming the network.

The analysis is on by default and runs per packet as the file opens [@wireshark-tcp-analysis].

### TLS

The RSA-private-key method works only for non-(EC)DHE suites, SSLv3 to TLS 1.2, and non-resumed sessions with the ClientKeyExchange visible [@wireshark-tls]. For everything else, set `SSLKEYLOGFILE` in the client process (Firefox and Chrome support it) and set the Wireshark `tls.keylog_file` preference [@wireshark-tls]. `editcap --inject-secrets` embeds the secrets in a pcapng so the file travels with its keys [@wireshark-tls]. The key log decrypts every session it covers, so handle it like a credential (practice).

## Practical examples

Bounded capture of one flow on a host (options from [@tcpdump-man], filters from [@pcap-filter]; invocation is practice):

```sh
sudo tcpdump -n -i eth0 -s 128 -c 20000 -Z tcpdump \
  -w /tmp/api.pcap 'host 192.0.2.10 and tcp port 443'
```

Rotating ring buffer, ten 100 MB files (default `-C` unit is millions of bytes [@tcpdump-man]):

```sh
sudo tcpdump -n -i eth0 -C 100 -W 10 -w /tmp/ring.pcap 'tcp port 5432'
```

SYN and FIN only, from the man page examples [@tcpdump-man]:

```sh
tcpdump -n 'tcp[tcpflags] & (tcp-syn|tcp-fin) != 0'
```

A short snap length captures headers only (derivation): TLS payload is unreadable anyway, and less data reaches disk.

Wireshark display filters for the flags above: `tcp.analysis.retransmission`, `tcp.analysis.zero_window`, `tcp.analysis.duplicate_ack` [@wireshark-tcp-analysis].

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Trace shows "previous segment not captured" | Capture dropped packets, or loss before the capture point | tcpdump "dropped by kernel" count [@tcpdump-man] |
| Expected traffic absent | Wrong interface, filter, or fragments | Try `-i any`; check fragment note [@pcap-filter] |
| Bursts of retransmissions then recovery | Loss on path | Compare captures at both ends |
| Sender idle, tiny probes | Zero window | `tcp.analysis.zero_window` [@wireshark-tcp-analysis] |
| Immediate RST on connect | Nothing listening or filtered with reset | RST in reply to the SYN [@rfc9293] |
| TLS stays encrypted | TLS 1.3 or ECDHE with an RSA key | Use key log [@wireshark-tls] |
| Disk fills | Unbounded capture | Use `-c`, `-C`/`-W` [@tcpdump-man] |

## Trade-offs

- Snap length: headers only is small and safer; full payload is needed for application bugs but may contain secrets (practice).
- Capture on host versus mirror/tap: host sees post-NIC data, may distort timing; a mirror port is separate infrastructure (practice).
- Rotating ring versus triggered capture: a ring catches intermittent faults; it needs a stop trigger.
- Key log: one-session decryption convenience versus handling a secret.

## Troubleshooting

1. State the hypothesis ("SYN reaches server") and the capture point that tests it.
2. Capture with `-n`, a host/port filter, and limits.
3. Check the kernel drop count at exit.
4. Find the connection start; read the handshake and timings.
5. Look for retransmission, RST and zero-window flags in Wireshark.
6. Capture at the second point and diff.
7. For TLS, enable the key log (client or server application) and re-run.

## Related topics

- [TCP](topic:tcp): the state machine and fields traced here.
- [Troubleshooting method](topic:troubleshooting-method): when to reach for a capture.
- [Linux network stack](topic:linux-network-stack): where drops happen before the capture sees them.
- [TLS](topic:tls): handshake you decrypt.
