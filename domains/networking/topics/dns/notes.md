---
domain: networking
topic: dns
type: notes
title: DNS resolution
updated: 2026-11-30
word_budget: 900
references:
  - id: rfc1034
    title: "RFC 1034: Domain Names - Concepts and Facilities"
    url: https://www.rfc-editor.org/rfc/rfc1034
    org: IETF
    accessed: 2026-11-30
    section: "3.6 Resource Records; 4.2.1 Technical considerations; 4.3 Name server internals; 5.3 Resolver internals"
    kind: spec
    anchors:
      - quote: "Each node has a label, which is zero to 63 octets"
        supports: "DNS labels are at most 63 octets"
  - id: rfc1035
    title: "RFC 1035: Domain Names - Implementation and Specification"
    url: https://www.rfc-editor.org/rfc/rfc1035
    org: IETF
    accessed: 2026-11-30
    section: "3.3.13 SOA RDATA format; 4.1.1 Header section format; 4.2 Transport"
    kind: spec
    anchors:
      - quote: "messages carried by UDP are restricted to 512 bytes"
        supports: "Classic DNS limits a UDP message to 512 bytes"
      - quote: "on server port 53 (decimal)"
        supports: "DNS uses port 53 over TCP and UDP"
      - quote: "prefixed with a two byte length field"
        supports: "TCP framing uses a two-byte length prefix"
  - id: rfc2181
    title: "RFC 2181: Clarifications to the DNS Specification"
    url: https://www.rfc-editor.org/rfc/rfc2181
    org: IETF
    accessed: 2026-11-30
    section: "5 Resource Record Sets; 6 Zone Cuts; 8 Time to Live; 9 The TC (truncated) header bit; 10 Naming issues"
    kind: spec
    anchors:
      - quote: "a maximum value of 2147483647"
        supports: "Maximum TTL value is 2147483647"
  - id: rfc2308
    title: "RFC 2308: Negative Caching of DNS Queries (DNS NCACHE)"
    url: https://www.rfc-editor.org/rfc/rfc2308
    org: IETF
    accessed: 2026-11-30
    section: "Sections 1 to 5, 7 and 8"
    kind: spec
  - id: rfc9499
    title: "RFC 9499: DNS Terminology"
    url: https://www.rfc-editor.org/rfc/rfc9499
    org: IETF
    author: P. Hoffman, K. Fujiwara
    published: 2024-03
    accessed: 2026-11-30
    section: "Sections 3, 5, 6 and 7"
    kind: spec
    anchors:
      - quote: "a server that knows the content of a DNS zone from local knowledge"
        supports: "authoritative server definition"
      - quote: "the name server acts in the role of a resolver and returns either an error or the answer, but never referrals"
        supports: "a recursive resolver returns an answer or an error, never a referral"
      - quote: "Stub resolvers generally depend on a recursive resolver to undertake the actual resolution function"
        supports: "stub resolvers depend on a recursive resolver"
  - id: rfc6891
    title: "RFC 6891: Extension Mechanisms for DNS (EDNS(0))"
    url: https://www.rfc-editor.org/rfc/rfc6891
    org: IETF
    published: 2013-04
    accessed: 2026-11-30
    section: "Sections 6.1, 6.2 and 7"
    kind: spec
  - id: rfc7766
    title: "RFC 7766: DNS Transport over TCP - Implementation Requirements"
    url: https://www.rfc-editor.org/rfc/rfc7766
    org: IETF
    published: 2016-03
    accessed: 2026-11-30
    section: "Sections 4, 5, 6.2 and 8"
    kind: spec
    anchors:
      - quote: "All general-purpose DNS implementations MUST support both UDP and TCP transport"
        supports: "Both UDP and TCP are mandatory to support for general-purpose implementations"
  - id: rfc3596
    title: "RFC 3596: DNS Extensions to Support IP Version 6"
    url: https://www.rfc-editor.org/rfc/rfc3596
    org: IETF
    published: 2003-10
    accessed: 2026-11-30
    section: "2.1 AAAA record type"
    kind: spec
  - id: resolv-conf
    title: "resolv.conf(5) - Linux manual page"
    url: https://man7.org/linux/man-pages/man5/resolv.conf.5.html
    org: Linux man-pages project
    accessed: 2026-11-30
    section: "nameserver, search, options (ndots, timeout, attempts, rotate, use-vc)"
    kind: official-docs
    anchors:
      - quote: "Up to MAXNS (currently 3, see <res_state.h> ) name servers may be listed"
        supports: "at most 3 nameservers (MAXNS, currently 3)"
      - quote: "the default is RES_DFLRETRY (currently 2, see <resolv.h> ). The value for this option is silently capped to 5"
        supports: "attempts default is 2, capped at 5"
      - quote: "the default is RES_TIMEOUT (currently 5, see <resolv.h> ). The value for this option is silently capped to 30"
        supports: "timeout default is 5 seconds, capped at 30"
      - quote: "The default for n is 1, meaning that if there are any dots in a name"
        supports: "ndots default is 1"
      - quote: "the value for this option is silently capped to 15"
        supports: "ndots is capped at 15"
  - id: node-dns
    title: "Node.js documentation: DNS"
    url: https://nodejs.org/api/dns.html
    org: OpenJS Foundation
    accessed: 2026-11-30
    section: "Implementation considerations; dns.lookup(); Resolver options; Error codes"
    kind: official-docs
    anchors:
      - quote: "dns.lookup() uses the operating system facilities to perform name resolution"
        supports: "dns.lookup() takes the OS resolution path, unlike dns.resolve*()"
      - quote: "they do not use the same set of configuration files that dns.lookup() uses"
        supports: "dns.resolve*() skips /etc/hosts"
      - quote: "This network communication is always done asynchronously and does not use libuv's threadpool"
        supports: "dns.resolve*() does not use the libuv threadpool"
      - quote: "err.code will be set to 'ENOTFOUND' not only when the host name does not exist"
        supports: "ENOTFOUND is also reported for other lookup failures"
  - id: route53-alias
    title: "Amazon Route 53 Developer Guide: Choosing between alias and non-alias records"
    url: https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/resource-record-sets-choosing-alias-non-alias.html
    org: AWS
    accessed: 2026-11-30
    section: "Comparison of alias and CNAME records"
    kind: official-docs
  - id: k8s-dns
    title: "Kubernetes documentation: DNS for Services and Pods"
    url: https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
    org: Kubernetes
    accessed: 2026-11-30
    kind: official-docs
  - id: dig-man
    title: "BIND 9 Administrator Reference Manual: dig - DNS lookup utility"
    url: https://bind9.readthedocs.io/en/latest/manpages.html
    org: Internet Systems Consortium
    accessed: 2026-11-30
    section: "dig: QUERY OPTIONS"
    kind: official-docs
    anchors:
      - quote: "The default timeout is 5 seconds"
        supports: "dig +timeout default is 5 seconds"
  - id: systemd-resolved
    title: "systemd-resolved.service(8)"
    url: https://www.freedesktop.org/software/systemd/man/latest/systemd-resolved.service.html
    org: systemd
    accessed: 2026-11-30
    kind: official-docs
    anchors:
      - quote: "It implements a caching and validating DNS/DNSSEC stub resolver"
        supports: "systemd-resolved provides an OS-level DNS cache"
  - id: chromium-dns
    title: "Chromium source: net/dns/README.md (Chrome Host Resolution)"
    url: https://chromium.googlesource.com/chromium/src/+/main/net/dns/README.md
    org: The Chromium Projects
    accessed: 2026-11-30
    kind: official-docs
    anchors:
      - quote: "Secure DNS requests cannot be made using the system resolver"
        supports: "Chromium cannot send Secure DNS requests through the system resolver"
      - quote: "including an owned net::HostCache"
        supports: "Chromium host resolution keeps its own host cache (net::HostCache) in the browser"
---

## Core ideas

- A hierarchical database split into zones; a zone's authoritative servers hold its records, everyone else caches them [@rfc1034].
- Three roles: stub resolver (in the OS, asks one question), recursive resolver (does the walking and caching), authoritative server (answers from zone data) [@rfc9499].
- Resolution is a chain of referrals: root, then TLD, then the zone's own servers [@rfc1034].
- The TTL on each RRset is the only freshness control. "Propagation" is caches expiring; nothing is pushed [@rfc1034].
- Non-existence is cached too, for a time set by the zone's SOA [@rfc2308].
- UDP first; TCP when the response does not fit. Both are mandatory to support [@rfc7766].

## Key mechanisms

- **Stub to recursive:** stub sets RD; resolver returns an answer or an error, never a referral [@rfc1034][@rfc9499].
- **Recursive to authoritative (iterative):** ask the closest known servers; a non-authoritative server returns NS records in the authority section plus addresses in the additional section; repeat until a server answers with AA [@rfc1034].
- **Glue:** address records for name servers whose names lie below the zone cut, held by the parent and used only in referrals [@rfc1034].
- **Negative answers:** authoritative server includes the SOA in the authority section; cache time is min(SOA TTL, SOA MINIMUM) [@rfc2308].
- **Truncation:** response too large for UDP gets the TC bit; client discards it and retries over TCP [@rfc2181][@rfc7766].
- **EDNS(0):** an OPT pseudo-record in the additional section advertises a larger UDP payload size [@rfc6891].
- **glibc stub:** tries `nameserver` entries in order, moves on after `timeout`, repeats the list `attempts` times; applies the `search` list to names with fewer than `ndots` dots [@resolv-conf].

## Facts worth remembering

| Fact | Value | Source |
|---|---|---|
| Port | 53, UDP and TCP | [@rfc1035] |
| Classic UDP message limit | 512 bytes | [@rfc1035] |
| EDNS UDP size | Sender-advertised, floor 512; RFC suggests 4096 to start, 1280 to 1410 over Ethernet | [@rfc6891] |
| TCP framing | Two-byte length prefix per message | [@rfc1035] |
| Label / name length | 63 octets / 255 octets | [@rfc1034] |
| TTL | Seconds; 0 means do not cache; max 2147483647 | [@rfc1035][@rfc2181] |
| RCODEs | 0 NOERROR, 1 FORMERR, 2 SERVFAIL, 3 NXDOMAIN (Name Error), 4 NOTIMP, 5 REFUSED | [@rfc1035] |
| NODATA | Not an RCODE: NOERROR with an empty answer section | [@rfc2308] |
| glibc resolv.conf defaults | `timeout:5` (max 30), `attempts:2` (max 5), `ndots:1` (max 15), at most 3 nameservers | [@resolv-conf] |
| dig defaults | 3 tries, 5 s timeout, search list off | [@dig-man] |
| AAAA | Type 28, one 128-bit address | [@rfc3596] |

## Common misconceptions

- **"DNS changes propagate across the internet."** The authoritative servers serve the new data at once. Each cache serves the old RRset until its remaining TTL expires [@rfc1034].
- **"I can CNAME my root domain."** A CNAME may not coexist with other data, and the apex always has SOA and NS records [@rfc1034][@rfc2181]. Provider alias records exist to work around this [@route53-alias].
- **"NOERROR means the lookup found something."** NOERROR with zero answers is NODATA: the name exists, the type does not [@rfc2308].
- **"NXDOMAIN ends when I create the record."** Caches keep it for min(SOA TTL, MINIMUM) [@rfc2308].
- **"DNS is UDP only; TCP 53 is for zone transfers."** TCP is required for all general-purpose implementations and is the fallback for truncated answers [@rfc7766].
- **"Node's `ENOTFOUND` means the name does not exist."** `dns.lookup()` also reports it for other lookup failures [@node-dns].
- **"`dig` shows what my app sees."** dig queries DNS servers directly and skips the search list by default [@dig-man]; `dns.lookup()` uses the OS path including `/etc/hosts` [@node-dns].

## Practical implications

- Lower a TTL one full old-TTL before a migration.
- Create a record before anything queries the name.
- Allow TCP 53 wherever you allow UDP 53.
- Changing name servers is slow: `.com` delegation NS records showed a 172800 s TTL in a `dig +trace` on 2026-11-30.
- Node's `dns.lookup()` runs `getaddrinfo` on the libuv thread pool, which Node's docs say can hurt performance in some applications; `dns.resolve*()` skips the pool and `/etc/hosts` [@node-dns].
- In Kubernetes pods, `ndots:5` plus three search domains multiplies queries for external names; check the pod's resolv.conf when DNS load or latency looks high [@k8s-dns][@resolv-conf].
- Debugging: read `status` and `flags`, then compare with `dig @authoritative +norecurse` [@dig-man].
- Stale answers come from the recursive resolver, an OS cache (systemd-resolved [@systemd-resolved]), a browser host cache [@chromium-dns], or an open connection that never re-resolved.
- Publishing zones, DNSSEC: [DNS operations](topic:dns-operations). Incident: [Facebook 2021](case:facebook-2021-bgp-dns-outage).

## Terminology

| Term | Definition |
|---|---|
| Stub resolver | A resolver that cannot resolve by itself and relies on a recursive resolver [@rfc9499] |
| Recursive resolver | Resolves in recursive mode, usually caching [@rfc9499] |
| Authoritative server | Knows a zone's content from local knowledge [@rfc9499] |
| Referral | A response pointing the querier at other servers [@rfc9499] |
| Zone apex | The name owning the zone's SOA and NS RRset [@rfc9499] |
| Zone cut | The boundary where a child zone is split off below a parent [@rfc9499] |
| RRset | All records with the same name, class and type; shares one TTL [@rfc2181] |
| NXDOMAIN / NODATA | Name does not exist / name exists without that type [@rfc2308] |
| EDNS(0) | Extension mechanism carried in an OPT pseudo-record [@rfc6891] |
