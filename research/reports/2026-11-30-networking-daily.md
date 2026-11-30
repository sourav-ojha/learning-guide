# Research report: networking, daily, 2026-11-30

## Summary

Developed the top unblocked candidate, `sockets-ports` (essential, foundation, prerequisite of 22 topics), to `draft`: notes and guide covering the 5-tuple, bind addresses, ephemeral ports and their per-destination limit, descriptor limits, and `SO_REUSEADDR`/`SO_REUSEPORT`. Queue-overflow detail already lives in the TCP deep dive and is linked, not repeated. No feed item outranked it; none was an error report in developed content.

## Decision

| Candidate | Kind | Decision | Reason |
|---|---|---|---|
| sockets-ports | develop | done | Highest score; blocks many topics; TCP and UDP guides already link to it |
| ip-routing | develop | deferred | Next in order |
| New feed items (AWS tunnel endpoints, Route 53 throttling, DNSSEC, Cloudflare eMudhra keys) | case-study | deferred | None teaches something missing from a developed topic more than the unwritten foundation topic |

## Changes

- `domains/networking/topics/sockets-ports/notes.md`, `guide.md`: new; address objectives 1, 3 and 4 fully. Objective 2 (SYN and accept queues) is covered by a pointer plus an observed `ss` listener, with the mechanism left to the TCP deep dive.
- `domains/networking/glossary.yaml`: added `file-descriptor-limit`. The existing notes already reference `ephemeral-port` and `connected-udp-socket`.
- `domains/networking/curriculum.yaml`: `sockets-ports` status `planned` -> `draft`.

Captured locally (Linux CI host, iproute2 6.19, Node 24): sysctl values, `ulimit`, `ss` output with three connections to one port, `EADDRINUSE` on a second bind and with `reusePort` on only the second socket. I also tried to demonstrate `EMFILE` with a lowered `ulimit -Sn`; it did not reproduce (the clients all connected), so the guide makes no claim from it. Probably Node raised its own soft limit, but I did not verify that.

## Sources used

| Source | Tier | Opened | Supports |
|---|---|---|---|
| RFC 6056, https://www.rfc-editor.org/rfc/rfc6056 | 1 | yes | 5-tuple, unique tuple requirement, randomisation rationale |
| ip(7) man page | 2 | yes | wildcard bind, one socket per pair, unbound connect, privileged ports |
| socket(7) man page | 2 | yes | SO_REUSEADDR, SO_REUSEPORT rules |
| bind(2) man page | 2 | yes | errors, port 0 and EADDRINUSE |
| accept(2) man page | 2 | yes | new fd, EMFILE/ENFILE |
| getrlimit(2) man page | 2 | yes | RLIMIT_NOFILE, soft/hard, inheritance, prlimit |
| Linux ip-sysctl | 2 | yes (first 100000 of 130062 characters) | port range, reserved ports, unprivileged start, somaxconn |
| Node.js v22 net docs | 2 | yes (all but the last 821 characters) | default host, backlog 511, reusePort, port 0 |

All fetches went through a summarising fetch tool, so quoted wording and section names should be checked against the pages.

## Rejected or inaccessible sources

None rejected. `IP_BIND_ADDRESS_NO_PORT` is not documented in the ip(7) page I fetched and only mentioned in ip-sysctl, so it is left out.

## Contradictions and uncertainty

- No contradictions with existing content found.
- RFC 6056 says the IANA dynamic range is 49152-65535 but recommends using the whole range 1024-65535; notes mention only the first.
- Not claimed because unverified: Linux's TIME-WAIT length (taken from the existing TCP guide; the capacity calculation states it as an assumption), what happens to a pending connection on `EMFILE`, and the container loopback example (background, uncited).

## Curriculum proposals

None.

## For the reviewer

- The `SO_REUSEADDR` description against socket(7), in particular that on Linux both sockets need it.
- The inference attached to `Recv-Q 2` on the captured listener (event loop blocked by the synchronous `ss` call).
- The capacity arithmetic (28 232 ports; ~470/s at an assumed 60 s).
- That the existing TCP guide's claim that Node sets `SO_REUSEADDR` still stands; I relied on it and did not recheck.
