# Research report: networking, daily, 2026-12-04

## Summary

Added the missing `## The 80/20` section to the `sockets-ports` guide, built only from claims the guide already makes and cites. No text was tightened or removed. The new feed items (an APNIC RPKI mirror post and two RFC announcements) did not outrank a curriculum gap.

## Decision

| Candidate | Kind | Decision | Reason |
|---|---|---|---|
| sockets-ports | improve | done | Missing 80/20; guide is within budget (about 2150 words after the addition), so a small non-destructive edit can be fully re-verified. |
| tcp, dns, http, tls, udp | improve | deferred | Each needs a 700-800 word cut plus an 80/20 section. Condensing about 800 words means re-opening a dozen sources per topic, which I did not do in this run. |
| ip-routing | improve | deferred | Not attempted this run. |

Taking `sockets-ports` over the first-ranked `tcp` entry is a judgment call: it is a smaller unit that I could verify in full.

## Changes

- `domains/networking/topics/sockets-ports/guide.md`: new `## The 80/20` after "Why it matters" (five bullets and a `Defer:` line). `updated` and the `accessed` dates of the six references re-opened this run are now 2026-12-04.

## Sources used

| Source | Tier | Opened | Supports |
|---|---|---|---|
| RFC 6056, https://www.rfc-editor.org/rfc/rfc6056 | 1 | yes | 5-tuple identifies the instance; ephemeral selection must give a unique five-tuple |
| ip(7), https://man7.org/linux/man-pages/man7/ip.7.html | 2 | yes | INADDR_ANY binds all local interfaces; one socket per (address, port); EADDRINUSE |
| accept(2), https://man7.org/linux/man-pages/man2/accept.2.html | 2 | yes | accept returns a new descriptor, listener unaffected; EMFILE/ENFILE |
| getrlimit(2), https://man7.org/linux/man-pages/man2/getrlimit.2.html | 2 | yes | RLIMIT_NOFILE; exceeding it yields EMFILE |
| socket(7), https://man7.org/linux/man-pages/man7/socket.7.html | 2 | yes | SO_REUSEPORT must be set on each socket including the first |
| IP Sysctl, https://docs.kernel.org/networking/ip-sysctl.html | 2 | yes (first 100,000 of about 130,000 characters) | ip_local_port_range default 32768 to 60999 |

## Rejected or inaccessible sources

None. The tail of the IP Sysctl page was not read; nothing added relies on it.

## Contradictions and uncertainty

None found. Caveat: I re-read only the passages behind the sentences I added. The other claims in the guide (for example `ip_local_reserved_ports`, `SO_REUSEADDR` and the Node behaviour) keep their earlier `accessed` dates and were not re-verified.

## Curriculum proposals

None.

## For the reviewer

- The 80/20 sentence "Port selection must yield a unique 5-tuple [@rfc6056]" (RFC 6056 section 2.2). The sentence after it ("so a client ... can run out") is a derivation, not an RFC statement.
- Whether the 80/20 bullets stay consistent with the existing body text.
