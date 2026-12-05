---
domain: networking
topic: packet-analysis
type: notes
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

## Core ideas

- A capture is ground truth about what crossed one interface; logs only say what an application believed.
- Capture where it answers the question: the same flow captured on both sides of a hop shows which side dropped, delayed or rewrote packets (practice).
- Narrow with a capture filter, write to a file with `-w`, analyse offline in Wireshark.
- TCP symptoms (retransmission, RST, zero window) are visible in sequence, ACK and window fields.
- Encrypted payloads need session secrets, not the server private key, in the TLS 1.3 / ECDHE era [@wireshark-tls].

## Key mechanisms

- tcpdump captures with a BPF-style filter expression written in pcap-filter syntax [@tcpdump-man; @pcap-filter].
- Wireshark's TCP analysis runs per packet and annotates conversations with flags such as retransmission, dup ACK and zero window [@wireshark-tcp-analysis].
- TLS decryption: log secrets via `SSLKEYLOGFILE` and point Wireshark at the file [@wireshark-tls].

## Facts worth remembering

| Item | Fact |
|---|---|
| Default snap length | 262144 bytes [@tcpdump-man] |
| `-n` | No address or port name conversion [@tcpdump-man] |
| `-C size` | Rotate at size; unit is millions of bytes by default [@tcpdump-man] |
| `-G` / `-W` | Time rotation; file-count limit [@tcpdump-man] |
| `-Z user` | Drop root privileges after opening the device [@tcpdump-man] |
| "dropped by kernel" | Packets lost for lack of buffer space in the OS capture mechanism [@tcpdump-man] |
| `-i any` | Captures all regular interfaces, without promiscuous mode [@tcpdump-man] |
| Port match, IPv4 | Only unfragmented packets or first fragments [@pcap-filter] |
| RST rule | Sent for a segment that does not belong to the current connection; from CLOSED, for any non-RST segment [@rfc9293] |
| Zero-window probes | First after the RTO; intervals grow exponentially [@rfc9293] |

## Common misconceptions

- "No retransmission seen means no loss." The capture point may be upstream of the loss, or the capture itself dropped packets [@tcpdump-man].
- "The server private key decrypts any capture." Only for RSA key exchange, TLS 1.0 to 1.2, not resumed sessions; not TLS 1.3 or (EC)DHE [@wireshark-tls].
- "A zero window is a network problem." It is the receiver telling the sender to pause, often an application not reading [@wireshark-tcp-analysis].
- "`tcpdump port 80` sees all fragments." Not for later IPv4 fragments [@pcap-filter].

## Practical implications

- Capture with `-n`, a tight filter, `-c` or rotation, and `-Z`, so a capture on a production host is bounded (practice; options from [@tcpdump-man]).
- Save to pcap, analyse elsewhere.
- Compare client-side and server-side captures to localise a fault (practice).
- For TLS, enable key logging in the client (or server) application; the key log works in all cases, unlike the RSA private key method [@wireshark-tls].

## Terminology

- Snap length: bytes kept per packet [@tcpdump-man].
- Capture filter: expression applied at capture time (pcap-filter).
- Display filter: Wireshark filter applied after capture.
- Dup ACK, zero window, window full: Wireshark TCP analysis flags [@wireshark-tcp-analysis].
- [Zero window](glossary:zero-window): receiver advertises no buffer space.
- [SACK](glossary:sack): selective acknowledgment option.
