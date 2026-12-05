---
domain: networking
topic: troubleshooting-method
type: guide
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
      - quote: "28 Operation timeout. The specified time-out period was reached"
        supports: "curl exit 28 is a timeout"
      - quote: "The time, in seconds, it took from the start until the TCP connect to the remote host (or proxy) was completed"
        supports: "time_connect is cumulative from the start"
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
      - quote: "If the connection does not exist (CLOSED), then a reset is sent in response to any incoming segment except another reset"
        supports: "A SYN to a closed port is answered with RST"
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
      - quote: "0 = net unreachable; 1 = host unreachable; 2 = protocol unreachable; 3 = port unreachable; 4 = fragmentation needed and DF set"
        supports: "ICMP type 3 codes: 0 net, 1 host, 2 protocol, 3 port unreachable, 4 fragmentation needed"
---

## Why it matters

"It's down" is not a diagnosis. Most outages are one of a few layers failing in a recognisable way: name, route, port, TLS, or application. A fixed order of cheap tests, each reading a specific signal, localises the fault faster than guessing.

## The 80/20

- Convert the symptom into: which hop or layer, and which observation would prove it.
- Walk the stack bottom-up or bisect: DNS, reachability, TCP connect, TLS, HTTP.
- Learn four failure signatures: refused (fast RST), timeout (silence), reset (mid-stream RST), slow (phase breakdown) [@rfc9293][@curl-manpage].
- `curl -w` with timing variables plus its exit code answers most "which layer" questions in one command [@curl-manpage].
- Test from the failing location, and compare with a location that works.

Defer: packet capture analysis ([packet analysis](topic:packet-analysis)), latency tuning ([latency and performance](topic:latency-performance)).

## How it works

### Hypotheses first

For each symptom list what would produce it and a test that separates them. "Request hangs" splits into: name never resolves, connect never completes, TLS stalls, server never responds. One command can tell them apart; running ten unrelated tools cannot.

### The four signatures

| Signature | What the client sees | Typical cause |
|---|---|---|
| Refused | immediate error; curl exit 7 [@curl-manpage] | host reachable, nothing listening: the host answers a SYN with RST [@rfc9293] |
| Timed out | wait, then curl exit 28 [@curl-manpage] | packets dropped: firewall, security group, wrong route (derivation) |
| Reset | established, then connection reset | peer or middlebox lost state, for example a NAT idle timeout (see [NAT](topic:nat)) |
| Silently dropped | looks like timeout | no reply and no ICMP; only a capture at both ends shows where |

A router or host may also report failure with ICMP Destination Unreachable, whose codes distinguish net, host, protocol, port unreachable and fragmentation needed [@rfc792].

### Choosing the tool

| Question | Tool |
|---|---|
| Does the name resolve, to what? | `dig +short name` |
| Is the host reachable at IP level? | `ping`, `traceroute`, `mtr` (ICMP can be filtered) |
| Is the port open from here? | `nc -vz host port`, or `curl` |
| Who is listening locally? | `ss -ltnp` |
| Does TLS complete, with what certificate? | `openssl s_client -connect host:443 -servername host` |
| Where does the time go? | `curl -w` timing |

## Practical examples

Real capture from this machine against a healthy HTTPS endpoint:

```
$ curl -s -o /dev/null -m 10 -w 'dns=%{time_namelookup} connect=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total}\n' https://example.com
dns=0.008393 connect=0.012629 tls=0.025109 ttfb=0.037210 total=0.037285
```

The variables are cumulative marks from the start [@curl-manpage]. So connect took 0.0042 s, TLS 0.0125 s, and the server 0.0121 s between TLS and first byte (derivation from the numbers above). A large jump at one mark names the guilty phase.

Real captures of the other signatures:

```
$ curl -sS http://127.0.0.1:1/            # nothing listening
curl: (7) Failed to connect to 127.0.0.1 port 1 after 0 ms: Couldn't connect to server
$ curl -sS http://nonexistent.invalid/
curl: (6) Could not resolve host: nonexistent.invalid
$ curl -sS -m 3 http://10.255.255.1/      # unrouted private address
curl: (28) Connection timed out after 3006 milliseconds
```

Exit codes 7, 6 and 28 are as documented [@curl-manpage]. The timeout case here is on macOS; what a given network does with the unrouted address varies.

## Failure modes

| Symptom | Likely layer | Confirm |
|---|---|---|
| exit 6 [@curl-manpage] | DNS | `dig`; compare resolvers |
| exit 7 fast [@curl-manpage] | nothing listening or host rejecting | `ss -ltn` on the target; SG or firewall rejecting |
| exit 28 at connect [@curl-manpage] | drop in path | traceroute/capture; check firewall and routes |
| exit 35 [@curl-manpage] | TLS handshake | `openssl s_client` output |
| exit 60 [@curl-manpage] | certificate trust | chain and CA bundle; see [TLS](topic:tls) |
| large responses hang | MTU | see [ICMP and MTU](topic:icmp-mtu) |
| fine until idle, then reset | middlebox timeout | see [NAT](topic:nat) |

## Trade-offs

- ICMP tools are quick but filtered often; TCP-level tests (`nc`, `curl`) test what your app uses.
- Testing from your laptop is easy but misses the path your service takes; testing from the host is more faithful and needs access.
- Capturing packets settles arguments but costs time and may need privileges; do it after the cheap tests.

## Troubleshooting

1. Write down symptom, since when, from where, to what name or IP and port.
2. `dig` the name. Pin the IP with curl's resolve option if you suspect DNS.
3. Connect: `nc -vz` or `curl -v`. Classify as refused, timed out or established.
4. If established, check TLS with `openssl s_client`, then HTTP status and headers.
5. If intermittent, run `curl -w` repeatedly and compare phases.
6. If still unclear, capture on both ends; see [packet analysis](topic:packet-analysis).

## Related topics

- [TCP](topic:tcp): refused, reset, retransmission behaviour.
- [DNS](topic:dns), [TLS](topic:tls), [HTTP](topic:http): the layers the tests separate.
- [ICMP and MTU](topic:icmp-mtu): why ping and traceroute mislead.
- Defer: packet analysis and performance tuning.
