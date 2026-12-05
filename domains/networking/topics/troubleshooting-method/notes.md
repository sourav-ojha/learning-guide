---
domain: networking
topic: troubleshooting-method
type: notes
title: Network troubleshooting method and tools
updated: 2026-12-02
references:
  - id: curl-manpage
    title: "curl.1 the man page"
    url: https://curl.se/docs/manpage.html
    org: curl project
    accessed: 2026-12-02
    section: "--write-out variables; EXIT CODES"
    kind: official-docs
    anchors:
      - quote: "6 Could not resolve host. The given remote host could not be resolved. 7 Failed to connect to host."
        supports: "curl exit 6 is could not resolve host; 7 is failed to connect"
      - quote: "28 Operation timeout. The specified time-out period was reached according to the conditions."
        supports: "curl exit 28 is timeout"
      - quote: "35 SSL connect error. The SSL handshaking failed."
        supports: "curl exit 35 is TLS handshake error"
      - quote: "60 Peer certificate cannot be authenticated with known CA certificates."
        supports: "curl exit 60 is certificate not verifiable"
      - quote: "time_connect The time, in seconds, it took from the start until the TCP connect to the remote host (or proxy) was completed."
        supports: "time_connect is measured from the start of the transfer (cumulative)"
      - quote: "time_namelookup The time, in seconds, it took from the start until the name resolving was completed."
        supports: "time_namelookup is measured from the start"
      - quote: "time_appconnect The time, in seconds, it took from the start until the SSL/SSH/etc connect/handshake to the remote host was completed."
        supports: "time_appconnect is measured from the start"
      - quote: "time_starttransfer The time, in seconds, it took from the start until the first byte was received."
        supports: "time_starttransfer is measured from the start"
      - quote: "time_total The total time, in seconds, that the full operation lasted."
        supports: "time_total is the duration of the full operation"
  - id: rfc9293
    title: "RFC 9293: Transmission Control Protocol (TCP)"
    url: https://www.rfc-editor.org/rfc/rfc9293
    org: IETF
    author: W. Eddy (Ed.)
    published: 2022-08
    accessed: 2026-12-02
    section: "3.5.2 Reset Generation"
    kind: spec
    anchors:
      - quote: "If the connection does not exist (CLOSED), then a reset is sent in response to any incoming segment except another reset."
        supports: "a segment for a nonexistent connection gets RST (the refused case)"
      - quote: "A SYN segment that does not match an existing connection is rejected by this means."
        supports: "a SYN with no matching connection is rejected with RST"
  - id: rfc792
    title: "RFC 792: Internet Control Message Protocol"
    url: https://www.rfc-editor.org/rfc/rfc792
    org: IETF
    author: J. Postel
    published: 1981-09
    accessed: 2026-12-02
    section: "Echo or Echo Reply; Time Exceeded; Destination Unreachable"
    kind: spec
    anchors:
      - quote: "Code 0 = net unreachable; 1 = host unreachable; 2 = protocol unreachable; 3 = port unreachable; 4 = fragmentation needed and DF set"
        supports: "Destination Unreachable code 3 is port unreachable, code 4 is fragmentation needed (DF set)"
      - quote: "The data received in the echo message must be returned in the echo reply message."
        supports: "ping relies on Echo and Echo Reply"
---

## Core ideas

- Turn a symptom into a hypothesis about one layer, then pick the cheapest test that splits the possibilities in half (practice).
- Test in order: name resolution, reachability, port, TLS, HTTP. Each step isolates a layer.
- "Refused", "reset", "timed out" and "silently dropped" are different observations with different causes.
- `curl` timing variables are cumulative marks, so subtract adjacent ones to get each phase.
- Ping success or failure alone proves little; test the real protocol and port.

## Key mechanisms

| Observation | Meaning | Source |
|---|---|---|
| Connect fails immediately, RST | a host answered and no listener on that port | [@rfc9293] |
| Connect hangs until timeout | packets dropped, or no route or reply path (derivation) | [@rfc9293] |
| Connection established, then reset mid-transfer | middlebox or peer state loss (derivation) | |
| ICMP Destination Unreachable | a router or host reports why; code 3 is port unreachable, code 4 needs fragmentation | [@rfc792] |

## Facts worth remembering

- curl exit 6: could not resolve host; 7: failed to connect; 28: timeout; 35: TLS handshake error; 60: certificate not verifiable [@curl-manpage].
- `time_namelookup`, `time_connect`, `time_appconnect`, `time_starttransfer` and `time_total` are each measured from the start of the transfer, so they are cumulative; `time_total` is the duration of the full operation [@curl-manpage].
- A SYN with no matching connection is rejected with RST [@rfc9293].
- Ping uses Echo and Echo Reply, and Time Exceeded is the message a gateway may send when TTL reaches zero [@rfc792]. Inference: traceroute depends on those Time Exceeded replies; RFC 792 does not mention traceroute.

## Common misconceptions

- "Ping fails so the host is down." Echo may be filtered.
- "Timed out means refused." Refused is a fast RST; timeout is silence.
- "Slow means the network." Subtract the phases: it may be DNS or the server.

## Practical implications

- Always record exact error text and exit code; they discriminate layers.
- Test from the failing vantage point, and from a working one.
- Pin the target IP with `--resolve` to separate DNS from the rest (check the curl docs for syntax).
- Compare against a known-good path before theorising.

## Terminology

- **Refused**: active rejection, typically RST [@rfc9293].
- **Timed out**: no reply within the limit.
- **Black hole**: traffic dropped with no signal back.
- **Vantage point**: where a test runs from.
