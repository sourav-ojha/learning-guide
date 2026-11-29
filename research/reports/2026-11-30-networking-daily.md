# Research report: networking, daily, 2026-11-30

## Summary

Developed the planned topic `udp` (quick notes and learning guide) and moved it from `planned` to `draft`. It was the joint top candidate (score 85), is unblocked, is a direct or transitive prerequisite of 37 topics, and is already linked as a prerequisite by the existing `dns` draft. Five glossary terms the new material introduces were added.

## Decision

| Candidate | Kind | Decision | Reason |
|---|---|---|---|
| udp | develop | done | Score 85, no blockers; prerequisite of 37 topics including the already-drafted `dns`; unblocks `sockets-ports` |
| ip-routing | develop | deferred | Same score (85) and listed first by the selector, but prerequisite of 19 topics against 37. Next run |
| troubleshooting-method | develop | deferred | Lower score (69.9) |
| New feed items (40) | case-study / improve | rejected for this run | None reports an error in existing content and none is an incident report about a developed topic. Closest: APNIC "The DOs and don'ts of post-quantum DNSSEC" and "DNS topics at IETF 127" (DNSSEC and UDP-to-TCP shift), which belong to the planned `dns-operations` topic; Cloudflare "Probing DNS at Cloudflare" is test tooling, not an incident. Judged from title and summary only; none was opened |

## Changes

- `domains/networking/topics/udp/guide.md` (new, about 2,900 words). Objective 1 (what UDP adds to IP): "The header", "What the checksum does and does not protect", "Messages, not a stream", "The only feedback: ICMP", "No congestion control, and no return-address check". Objective 2 (size limits, MTU, fragmentation): "How big a datagram can be", size arithmetic example. Objective 3 (NAT, firewalls, load balancers): "Middleboxes invent connections", idle-timeout table, failure modes and troubleshooting steps 5 to 7.
- `domains/networking/topics/udp/notes.md` (new, under 900 words). Same scope, compressed.
- `domains/networking/curriculum.yaml`: `udp` status `planned` -> `draft`. No other field touched.
- `domains/networking/glossary.yaml`: added `pseudo-header`, `ephemeral-port`, `ip-fragmentation`, `connected-udp-socket`, `reflection-amplification`.
- `research/reports/2026-11-30-networking-daily.md`: this report.

## Sources used

| Source | Tier | Opened | Supports |
|---|---|---|---|
| RFC 768: User Datagram Protocol, https://www.rfc-editor.org/rfc/rfc768 | 1 | yes | Header fields, length minimum 8, checksum coverage and pseudo-header, zero checksum, optional source port, protocol 17, "delivery and duplicate protection are not guaranteed" |
| RFC 1122, https://www.rfc-editor.org/rfc/rfc1122 (section 4.1) | 1 | yes | UDP adds only checksum and ports; ICMP Port Unreachable for no listener; ICMP errors passed to the application; checksum default on, invalid checksum silently discarded; reply from the request's destination address |
| RFC 8085: UDP Usage Guidelines, https://www.rfc-editor.org/rfc/rfc8085 | 1 | yes (two reads, offsets 0 and 100000) | 8-byte header; message size guidance and 576/1280 defaults; duplicates, reordering, 2-minute delay; 1 s initial timeout and 1 datagram per 3 s; middlebox state timeouts; keepalive not under 15 s; connect is local; ICMP filtered and to be validated; spoofed sources and amplification; DTLS/IPsec |
| RFC 791: Internet Protocol, https://www.rfc-editor.org/rfc/rfc791 | 1 | yes | 576-byte minimum, total length 65,535, 20-byte minimum header, DF bit, reassembly at destination, reassembly timer discards |
| RFC 8200: IPv6, https://www.rfc-editor.org/rfc/rfc8200 | 1 | yes | 1280 minimum MTU, source-only fragmentation, 60 s reassembly, mandatory UDP checksum and zero-checksum discard, 40-byte header (stated as 20 longer than IPv4's 20 in section 8.3) |
| RFC 8900: IP Fragmentation Considered Fragile, https://www.rfc-editor.org/rfc/rfc8900 | 1 | yes | Later fragments lack ports; stateless firewall, ECMP and load balancer behaviour; reassembly as attack surface; do not rely on fragmentation |
| RFC 4787: NAT Behavioral Requirements for Unicast UDP, https://www.rfc-editor.org/rfc/rfc4787 | 1 | yes | REQ-5 (2 minutes minimum, 5 minutes recommended default), REQ-6 (outbound refresh mandatory, inbound optional) |
| RFC 9000: QUIC, https://www.rfc-editor.org/rfc/rfc9000 (sections 1 and 14) | 1 | yes (three reads) | QUIC packets carried in UDP datagrams; 1,200-byte path requirement; no IP fragmentation |
| udp(7), https://man7.org/linux/man-pages/man7/udp.7.html | 2 | yes | One packet per receive, MSG_TRUNC, connect sets default destination, automatic port binding, ECONNREFUSED and "errors even when not connected" |
| socket(7), https://man7.org/linux/man-pages/man7/socket.7.html | 2 | yes | SO_RCVBUF doubling, rmem_default, rmem_max, SO_RXQ_OVFL |
| IP Sysctl, https://docs.kernel.org/networking/ip-sysctl.html | 2 | yes | ip_local_port_range default 32768 to 60999; Destination Unreachable in the default icmp_ratemask |
| ss(8), https://man7.org/linux/man-pages/man8/ss.8.html | 2 | yes | -u, -a, -n, -p, -m and the skmem fields |
| Node.js v22 dgram, https://nodejs.org/docs/latest-v22.x/api/dgram.html | 2 | yes | connect() semantics, send callback, 65,507-byte figure, silent drop note, recvBufferSize |
| AWS NLB guide, https://docs.aws.amazon.com/elasticloadbalancing/latest/network/network-load-balancers.html | 2 | yes | UDP flow state, 120 s fixed idle timeout, new target after timeout |
| AWS EC2 security group connection tracking, https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/security-group-connection-tracking.html | 2 | yes | UDP 30 s and UDP stream 180 s timeouts, untracked connections |
| tcpdump(1), https://www.tcpdump.org/manpages/tcpdump.1.html | not in registry | yes | -n, -v, fragments after the first carry no higher-level header. Used because it is the tool's own manual; already cited by the `tcp` guide |
| pcap-filter(7), https://www.tcpdump.org/manpages/pcap-filter.7.html | not in registry | yes | `port` matches only first or unfragmented IPv4 packets; `icmp[icmptype]` and `icmp-unreach`. Same justification |

## Rejected or inaccessible sources

- https://raw.githubusercontent.com/torvalds/linux/v6.12/net/ipv4/udp.c and `.../net/ipv4/proc.c`: HTTP 429, not retrieved. Intended to verify (a) the names of the Linux UDP counters (`RcvbufErrors`, `NoPorts`) and (b) whether ICMP errors reach unconnected sockets. Neither claim was written as fact; see below.
- https://docs.kernel.org/networking/snmp_counter.html: opened, contains no UDP counters. Not cited.
- https://man7.org/linux/man-pages/man7/ip.7.html: opened; the current page no longer describes `IP_MTU_DISCOVER`, `IP_RECVERR` or the fragment sysctls (moved to other pages). Not cited.
- https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-troubleshooting.html: opened, says nothing about UDP timeouts. Not cited.
- RFC 9000 sections 8, 9 and 10.1.2 were not in the portions retrieved, so the anti-amplification limit, connection migration and the keep-alive guidance are not stated.
- No retrieved page contained text addressed to an agent.

## Contradictions and uncertainty

- No claim in existing content was contradicted.
- udp(7) states that fatal errors are passed to the user "even when the socket is not connected". It is widely reported that Linux delivers ICMP port unreachable to unconnected sockets only with `IP_RECVERR`. The kernel source could not be fetched, so the guide quotes the man page and flags the reported behaviour as unconfirmed in the sentence itself.
- udp(7) says Linux UDP does path MTU discovery by default and returns `EMSGSIZE` for oversize writes. The exact behaviour depends on the `IP_MTU_DISCOVER` mode, which I could not read from a primary page this run. Left out of the guide entirely; `icmp-mtu` should cover it.
- Linux UDP SNMP counter names are left out; the guide uses the documented `ss -m` drop field and `SO_RXQ_OVFL` instead.
- The command outputs in "Practical examples" (`tcpdump`, `ss`) are illustrative of the format and say so in the text. They were not captured: this run had no shell access beyond setup and validation. The numbers inside them (ports, lengths, `d1873`, `rb212992`) are placeholders, not measurements. A reviewer should replace them with captured output or remove them.
- "A 4,000-byte datagram on a 1500-byte IPv4 path becomes three packets" is my arithmetic (4,008 bytes of IP payload at 1,480 per fragment), not a quoted figure.
- The notes' "UDP is faster than TCP" misconception is reasoning, not a sourced claim.

## Curriculum proposals

None. Observation only: `udp` lists `icmp-mtu` as related, and the guide pushes path MTU discovery there; `icmp-mtu` is blocked on `ip-routing`, which raises the value of doing `ip-routing` next.

Glossary terms added (all sourced): `pseudo-header`, `ephemeral-port`, `ip-fragmentation`, `connected-udp-socket`, `reflection-amplification`.

## For the reviewer

1. AWS timeouts: security group UDP 30 s / UDP stream 180 s, and NLB UDP 120 s "cannot be changed" with re-routing to a new target. These are vendor defaults that drift.
2. RFC 4787 REQ-5: mapping timer must not expire in under 2 minutes, default of 5 minutes or more recommended; and RFC 8085 section 3.5: keepalives no more often than every 15 seconds.
3. The ICMP paragraph: udp(7)'s statement about unconnected sockets versus actual Linux behaviour (flagged as unconfirmed in the text).
4. The size table: 548 and 1,232 as "safe when the path is unknown" derive from RFC 8085 section 3.2 (576 and 1280 minus headers); check the wording against that section, and the illustrative command output noted above.
