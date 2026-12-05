---
domain: networking
topic: dns
type: guide
title: DNS resolution
updated: 2026-12-05
word_budget: 3200
references:
  - id: rfc1034
    title: "RFC 1034: Domain Names - Concepts and Facilities"
    url: https://www.rfc-editor.org/rfc/rfc1034
    org: IETF
    accessed: 2026-11-30
    section: "3.6 Resource Records; 4.2.1 Technical considerations; 4.3 Name server internals; 5.3 Resolver internals"
    kind: spec
  - id: rfc1035
    title: "RFC 1035: Domain Names - Implementation and Specification"
    url: https://www.rfc-editor.org/rfc/rfc1035
    org: IETF
    accessed: 2026-11-30
    section: "3.3.13 SOA RDATA format; 4.1.1 Header section format; 4.2 Transport"
    kind: spec
    anchors:
      - quote: "Messages carried by UDP are restricted to 512 bytes"
        supports: "Classic DNS limits a UDP message to 512 bytes (excluding IP/UDP headers)"
      - quote: "prefixed with a two byte length field"
        supports: "DNS over TCP prefixes each message with a two-byte length"
      - quote: "Longer messages are truncated and the TC bit is set in the header"
        supports: "A response that does not fit is truncated and the TC bit is set"
      - quote: "A <domain-name> which specifies a host willing to act as a mail exchange for the owner name"
        supports: "MX: a mail exchange host"
  - id: rfc2181
    title: "RFC 2181: Clarifications to the DNS Specification"
    url: https://www.rfc-editor.org/rfc/rfc2181
    org: IETF
    accessed: 2026-11-30
    section: "5 Resource Record Sets; 6 Zone Cuts; 8 Time to Live; 9 The TC (truncated) header bit; 10 Naming issues"
    kind: spec
    anchors:
      - quote: "the TTLs of all RRs in an RRSet must be the same"
        supports: "All records in an RRset carry the same TTL"
      - quote: "The domain name used as the value of a NS resource record, or part of the value of a MX resource record must not be an alias"
        supports: "NS and MX targets must never be aliases: the domain name used as the value of a NS record or part of an MX record must not be an alias; MX target must not be an alias"
      - quote: "Searching for either NS or MX records causes \"additional section processing\""
        supports: "NS and MX targets: the server appends their address records to the answer in additional section processing, so the client needs no extra query"
      - quote: "it should ignore that response, and query again, using a mechanism, such as a TCP connection, that will permit larger replies"
        supports: "A response with TC set: the client should discard it and retry over TCP"
  - id: rfc2308
    title: "RFC 2308: Negative Caching of DNS Queries (DNS NCACHE)"
    url: https://www.rfc-editor.org/rfc/rfc2308
    org: IETF
    accessed: 2026-11-30
    section: "Sections 1 to 5, 7 and 8"
    kind: spec
    anchors:
      - quote: "it MUST NOT cache it for longer than five (5) minutes"
        supports: "A resolver may cache a server failure for at most five minutes"
      - quote: "The TTL of this record is set from the minimum of the MINIMUM field of the SOA record and the TTL of the SOA itself"
        supports: "Negative-cache TTL is the smaller of the SOA TTL and its MINIMUM field"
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
      - quote: "A resolver that cannot perform all resolution itself. Stub resolvers generally depend on a recursive resolver"
        supports: "a stub resolver cannot perform all resolution itself and generally depends on a recursive resolver"
  - id: rfc6891
    title: "RFC 6891: Extension Mechanisms for DNS (EDNS(0))"
    url: https://www.rfc-editor.org/rfc/rfc6891
    org: IETF
    published: 2013-04
    accessed: 2026-11-30
    section: "Sections 6.1, 6.2 and 7"
    kind: spec
    anchors:
      - quote: "Choosing between 1280 and 1410 bytes for IP (v4 or v6) over Ethernet would be reasonable"
        supports: "EDNS UDP payload size of 1280 to 1410 bytes is a reasonable choice over Ethernet"
  - id: rfc7766
    title: "RFC 7766: DNS Transport over TCP - Implementation Requirements"
    url: https://www.rfc-editor.org/rfc/rfc7766
    org: IETF
    published: 2016-03
    accessed: 2026-11-30
    section: "Sections 4, 5, 6.2 and 8"
    kind: spec
    anchors:
      - quote: "All general-purpose DNS implementations MUST support both"
        supports: "Every general-purpose DNS implementation must support both UDP and TCP"
      - quote: "it takes the TC flag as an indication that it should retry over TCP instead"
        supports: "The client should discard a truncated response and retry over TCP"
  - id: rfc3596
    title: "RFC 3596: DNS Extensions to Support IP Version 6"
    url: https://www.rfc-editor.org/rfc/rfc3596
    org: IETF
    published: 2003-10
    accessed: 2026-11-30
    section: "2.1 AAAA record type"
    kind: spec
  - id: rfc8484
    title: "RFC 8484: DNS Queries over HTTPS (DoH)"
    url: https://www.rfc-editor.org/rfc/rfc8484
    org: IETF
    author: P. Hoffman, P. McManus
    published: 2018-10
    accessed: 2026-11-30
    kind: spec
  - id: rfc7858
    title: "RFC 7858: Specification for DNS over Transport Layer Security (TLS)"
    url: https://www.rfc-editor.org/rfc/rfc7858
    org: IETF
    published: 2016-05
    accessed: 2026-11-30
    kind: spec
    anchors:
      - quote: "a DNS server that supports DNS over TLS MUST listen for and accept TCP connections on port 853, unless it has mutual agreement with its clients"
        supports: "DNS over TLS uses TCP port 853 by default; servers listen there unless clients and servers agree on another port"
  - id: resolv-conf
    title: "resolv.conf(5) - Linux manual page"
    url: https://man7.org/linux/man-pages/man5/resolv.conf.5.html
    org: Linux man-pages project
    accessed: 2026-11-30
    section: "nameserver, search, options (ndots, timeout, attempts, rotate, use-vc)"
    kind: official-docs
    anchors:
      - quote: "the default is RES_TIMEOUT (currently 5"
        supports: "resolv.conf timeout default is 5 seconds (capped at 30)"
      - quote: "Resolver queries having fewer than ndots dots (default is 1) in them"
        supports: "ndots default is 1; names with fewer dots are tried with each search suffix"
      - quote: "Sets a threshold for the number of dots which must appear in a name"
        supports: "ndots: a name with fewer dots than the threshold (two dots, fewer than five) is tried with the search suffixes first, with glibc an absolute query only when the threshold is met"
      - quote: "By default, glibc performs IPv4 and IPv6 lookups in parallel since glibc 2.9"
        supports: "glibc looks up A and AAAA in parallel, so each name tried costs two queries"
      - quote: "Sets the amount of time the resolver will wait for a response from a remote name server before retrying the query via a different name server"
        supports: "If the first nameserver is unreachable the stub waits timeout before trying the next"
      - quote: "the resolver library queries them in the order listed"
        supports: "Nameservers are tried in the order listed"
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
        supports: "dns.resolve*() skips /etc/hosts and the other files dns.lookup() uses"
      - quote: "They will always use the network to perform DNS queries"
        supports: "dns.resolve*() always queries the network"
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
    anchors:
      - quote: "If an alias record points to an AWS resource, you can't set the time to live (TTL)"
        supports: "The TTL of a Route 53 alias to an AWS resource cannot be set"
  - id: k8s-dns
    title: "Kubernetes documentation: DNS for Services and Pods"
    url: https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
    org: Kubernetes
    accessed: 2026-11-30
    kind: official-docs
    anchors:
      - quote: "cluster.local options ndots:5"
        supports: "Kubernetes pod resolv.conf uses ndots:5 with the three search suffixes"
  - id: dig-man
    title: "BIND 9 Administrator Reference Manual: dig - DNS lookup utility"
    url: https://bind9.readthedocs.io/en/latest/manpages.html
    org: Internet Systems Consortium
    accessed: 2026-11-30
    section: "dig: QUERY OPTIONS"
    kind: official-docs
    anchors:
      - quote: "the search list is not used by default"
        supports: "dig does not apply the resolv.conf search list unless +search is set"
      - quote: "recursion is automatically disabled when the +nssearch or +trace query option is used"
        supports: "+trace turns recursion off"
      - quote: "This option ignores [or does not ignore] truncation in UDP responses instead of retrying with TCP"
        supports: "+ignore suppresses dig's default TCP retry after a truncated UDP response"
      - quote: "By default, TCP retries are performed"
        supports: "dig retries over TCP by default when TC is set"
  - id: systemd-resolved
    title: "systemd-resolved.service(8)"
    url: https://www.freedesktop.org/software/systemd/man/latest/systemd-resolved.service.html
    org: systemd
    accessed: 2026-11-30
    kind: official-docs
    anchors:
      - quote: "local DNS stub listener on the IP addresses 127.0.0.53 and 127.0.0.54"
        supports: "systemd-resolved stub listens on 127.0.0.53"
      - quote: "Sending this signal to systemd-resolved is equivalent to the resolvectl flush-caches command"
        supports: "resolvectl flush-caches flushes the systemd-resolved caches"
  - id: chromium-dns
    title: "Chromium source: net/dns/README.md (Chrome Host Resolution)"
    url: https://chromium.googlesource.com/chromium/src/+/main/net/dns/README.md
    org: The Chromium Projects
    accessed: 2026-11-30
    kind: official-docs
  - id: cloudflare-fb
    title: "Understanding how Facebook disappeared from the Internet"
    url: https://blog.cloudflare.com/october-2021-facebook-outage/
    org: Cloudflare
    author: Celso Martinho, Tom Strickx
    published: 2021-10-04
    accessed: 2026-11-30
    kind: engineering
---

## Why it matters

Almost every outbound connection starts with a name lookup that has its own servers, caches, timeouts and failure codes outside your code. DNS explains symptoms that otherwise look unrelated: a change that "works for me" but not for a colleague (two caches, two answers), a five-second stall before the first request (a dead resolver being waited on), `ENOTFOUND` for a name that plainly exists (a cached negative answer, or a failure reported as one), and a whole product disappearing while its servers are healthy ([the 2021 Facebook outage](case:facebook-2021-bgp-dns-outage)).

DNS is a distributed, hierarchical database queried mostly over [UDP](topic:udp). Each zone's operator publishes its own records and everyone else caches them for a time the operator chooses.

## The 80/20

- A stub resolver asks a recursive resolver, which walks root, TLD and authoritative servers by following referrals [@rfc9499] [@rfc1034].
- "Propagation" is cache expiry: the TTL is the maximum time a record may be cached, and nothing pushes changes to resolvers [@rfc1034] [@rfc1035].
- Non-existence is cached too, for the smaller of the SOA's TTL and its MINIMUM [@rfc2308]. Create a record before pointing clients at the name.
- A name with a CNAME may have no other data, so a CNAME cannot sit at the zone apex [@rfc1034] [@rfc2181].
- Stalls come from the stub: an unreachable first `nameserver` costs the `timeout` before the next is tried [@resolv-conf]. `dig` and `dns.lookup()` take different paths [@dig-man] [@node-dns].

Defer: DNSSEC validation internals, zone transfer mechanics (AXFR/IXFR), and the details of DoH and DoT deployment.

## How it works

### Three roles

```
app -> stub resolver -> recursive resolver -> root servers
       (in libc/OS)     (ISP, VPC, 1.1.1.1)  -> TLD servers (com.)
          cache?            cache            -> authoritative
                                                (example.com.)
```

| Role | What it does | Where you meet it |
|---|---|---|
| Stub resolver | Cannot perform all resolution itself and generally depends on a recursive resolver; sends a recursion-desired query to a configured recursive resolver and waits [@rfc9499] | glibc behind `getaddrinfo`, configured by `/etc/resolv.conf` [@resolv-conf] |
| Recursive resolver | Answers from cache or queries other servers itself; returns an answer or an error, never a referral [@rfc9499] | The VPC or ISP resolver, a public resolver, CoreDNS in a cluster |
| Authoritative server | Knows a zone's content from local knowledge, so it can answer without querying other servers [@rfc9499] | Route 53 hosted zone, your registrar's DNS |

The stub sets the RD (recursion desired) bit; a server that offers recursion sets RA (recursion available) in the reply [@rfc1034][@rfc1035]. Authoritative servers answer from their zone and set AA (authoritative answer) [@rfc1034].

### Iterative resolution, step by step

The recursive resolver does the walking. It works in iterative mode against authoritative servers: each one either answers or returns a referral, a pointer to servers closer to the answer [@rfc9499]. With a cold cache, resolving `www.github.com A` looks like this:

1. The resolver has no cached NS records for any ancestor of the name, so it falls back to its configured list of root servers (RFC 1034 calls this the safety belt, SBELT) [@rfc1034].
2. It asks a root server for `www.github.com A`. The root is not authoritative for it, so it copies the NS records for `com.` into the authority section and their addresses into the additional section: a referral [@rfc1034].
3. It asks a `com.` server the same question and gets a referral to the `github.com.` name servers.
4. It asks a `github.com.` server, which is authoritative and returns the answer with AA set.
5. If the answer is a CNAME and the query type was not CNAME, the resolver restarts the query at the target name [@rfc1034]. An authoritative server that also holds the target adds it to the same response [@rfc1034].
6. The resolver caches every RRset it learned, each for its own TTL, and returns the final answer to the stub.

The boundary where a parent hands a subtree to another set of servers is a zone cut; the parent holds NS records that name the child's servers [@rfc1034][@rfc9499]. When a name server's own name lies below the cut (`ns1.example.com` serving `example.com`), the parent must also hand out its address, or the resolver could never reach it. Those address records are glue: they live in the parent zone, are not authoritative data there, and are used only in referrals [@rfc1034]. Delegation design: [DNS operations](topic:dns-operations).

On a warm cache steps 1 to 3 disappear, because the `com.` and `github.com.` NS sets are already cached; most lookups cost the resolver one round trip.

### Records and RRsets

A record has an owner name, class (`IN`), type, TTL and data. Records with the same name, class and type form an RRset, the unit that is cached and returned; all records in an RRset must carry the same TTL [@rfc2181].

| Type | Holds | Notes |
|---|---|---|
| A | An IPv4 address [@rfc1035] | Several A records form one RRset |
| AAAA | A single 128-bit IPv6 address [@rfc3596] | Queried separately from A |
| CNAME | The canonical name this name is an alias for [@rfc1035] | See restrictions below |
| NS | An authoritative name server for the zone [@rfc1035] | Present at the apex and at each delegation |
| MX | A mail exchange [@rfc1035] | Target must not be an alias [@rfc2181] |
| TXT | Text strings [@rfc1035] | SPF, domain-verification tokens |
| SOA | Start of a zone of authority: primary server, contact, serial, refresh, retry, expire, minimum [@rfc1035] | One per zone, at the apex |

### CNAME restrictions

- A name that has a CNAME may have no other data. This guarantees an alias and its canonical name cannot disagree [@rfc1034]. The only exception is DNSSEC records [@rfc2181].
- A name may have only one CNAME [@rfc2181].
- NS and MX targets must never be aliases; the server appends their address records to the answer so the client needs no extra query [@rfc2181].

The apex restriction follows from the first rule. The zone apex is the name that owns the SOA and the zone's NS RRset, and those records are mandatory in every zone [@rfc9499][@rfc2181]. A CNAME there would have to coexist with them, which the rule forbids. So `www.example.com CNAME lb-123.elb.amazonaws.com` is legal and `example.com CNAME ...` is not.

Providers work around this at the authoritative server. A Route 53 alias record (a Route 53-specific extension) may be created at the apex; Route 53 resolves the AWS target itself and returns ordinary A or AAAA records, so resolvers see nothing unusual [@route53-alias]. Unlike a CNAME, an alias answers only the record type it was created for, and you cannot set the TTL of an alias to an AWS resource [@route53-alias].

### TTL, negative caching and "propagation"

The TTL is the maximum time a record may be kept in a cache, in seconds; zero means use it for this transaction only and do not cache it [@rfc1034][@rfc1035]. The zone owner sets it; nothing pushes changes to resolvers.

So "DNS propagation" is cache expiry. After a change the authoritative servers answer with the new data at once; each cache holding the old RRset serves it until its remaining TTL runs out. The worst case for a client is the old TTL, counted from its resolver's last fetch, plus whatever client-side caches add. So: lower the TTL at least one old-TTL before a planned change, then raise it afterwards.

Non-existence is cached too. There are two negative answers, and they are different:

| | RCODE | Meaning |
|---|---|---|
| NXDOMAIN | 3 (Name Error) | The name does not exist [@rfc2308] |
| NODATA | 0 (NOERROR), empty answer section | The name exists but has no records of the requested type; there is no dedicated code, it is inferred [@rfc2308] |

An authoritative server must include the zone's SOA in the authority section of both, and a resolver caches the negative answer for the smaller of the SOA's own TTL and its MINIMUM field [@rfc2308]. RFC 2308 redefined MINIMUM to mean exactly this negative-cache TTL; its older meaning as a default record TTL is deprecated [@rfc2308]. The consequence: if anything queries `new.example.com` before you create it, resolvers that saw the NXDOMAIN keep answering NXDOMAIN for up to that long after the record exists. Create the record before pointing clients at the name.

A resolver may also cache a server failure, for at most five minutes [@rfc2308].

### Layers of caching

A stale answer can come from any of these:

| Layer | Behaviour | Source |
|---|---|---|
| Recursive resolver | Caches per RRset, honouring TTL; this is the cache the protocol defines | [@rfc1034] |
| OS | Depends on the system. systemd-resolved is a caching stub resolver listening on 127.0.0.53; `resolvectl flush-caches` empties it. The glibc stub's own configuration file describes no cache at all | [@systemd-resolved][@resolv-conf] |
| Browser | Chromium keeps its own host cache per network context and can resolve with a built-in DNS client instead of the OS | [@chromium-dns] |
| Runtime | Node's `dns.lookup()` is a `getaddrinfo(3)` call on the libuv thread pool, so it sees whatever the OS returns. The Node documentation describes no result cache of its own for it | [@node-dns] |
| Connection pools | Not a DNS cache, but the usual reason a change is "ignored": an open keep-alive connection never re-resolves. See [connection management](topic:connection-management) | |

In Node, `dns.lookup()` is what the networking APIs call; it uses the OS resolution facilities, so `/etc/hosts` and `nsswitch.conf` apply, and because it runs as a blocking `getaddrinfo(3)` call on libuv's thread pool, the Node documentation warns of surprising negative performance implications for some applications [@node-dns]. `dns.resolve*()` always queries the network, does not use the thread pool and does not use `/etc/hosts`, so the two can disagree about the same name [@node-dns].

### Transport: UDP, 512 bytes, EDNS and TCP

Classic DNS limits a UDP message to 512 bytes. A response that does not fit is truncated and the TC bit is set [@rfc1035]; the client should discard it and retry over TCP [@rfc2181][@rfc7766]. TCP uses port 53 and prefixes each message with a two-byte length [@rfc1035].

EDNS(0) removes the need for most of those retries. The querier adds an OPT pseudo-record to the additional section that advertises the largest UDP payload it can accept [@rfc6891]. RFC 6891 suggests 4096 bytes as a starting value but warns that large values guarantee IP fragmentation, and names 1280 to 1410 bytes as a reasonable choice over Ethernet [@rfc6891]. In the outputs below, 1.1.1.1 advertises 1232.

TCP is not a zone-transfer-only path: every general-purpose DNS implementation must support both transports [@rfc7766]. A security group that allows only UDP 53 works until a response outgrows the advertised size, then fails for that name only.

Encrypted transports change the wire, not the model: DNS over TLS uses TCP port 853 by default (servers must listen there unless clients and servers agree on another port) for the stub-to-recursive hop [@rfc7858]; DNS over HTTPS carries the same messages as `application/dns-message` [@rfc8484]. Chromium's documentation says Secure DNS requests cannot be made using the system resolver [@chromium-dns]; inference: with that mode on, browser lookups can bypass the OS path your other tools use.

### The stub's own behaviour: resolv.conf

For glibc the knobs that decide how long a failed lookup takes are in `/etc/resolv.conf` [@resolv-conf]:

- `nameserver`: up to 3, tried in listed order; on timeout the next is tried, and the list is repeated up to `attempts` times.
- `options timeout:n`: wait per server, default 5 s (capped at 30). `attempts:n`: default 2 (capped at 5).
- `search` and `options ndots:n`: a name with fewer than `ndots` dots (default 1) is tried with each search suffix in turn.

## Practical examples

Output captured with dig 9.10.6 on 2026-11-30, trimmed.

### Reading a dig answer

```
$ dig @1.1.1.1 www.github.com A
;; ->>HEADER<<- opcode: QUERY, status: NOERROR, id: 9685
;; flags: qr rd ra; QUERY: 1, ANSWER: 2, AUTHORITY: 0, ADDITIONAL: 1

;; OPT PSEUDOSECTION:
; EDNS: version: 0, flags:; udp: 1232
;; QUESTION SECTION:
;www.github.com.          IN  A

;; ANSWER SECTION:
www.github.com.     1545  IN  CNAME  github.com.
github.com.         3     IN  A      135.235.149.144

;; Query time: 8 msec
;; SERVER: 1.1.1.1#53(1.1.1.1)
;; MSG SIZE  rcvd: 73
```

- `status` is the RCODE. `flags`: `qr` response, `rd` recursion requested, `ra` recursion offered [@rfc1035]. No `aa`: this came from a cache.
- `ADDITIONAL: 1` is the OPT pseudo-record, shown as the OPT PSEUDOSECTION with the server's UDP size [@rfc6891].
- The second column is the remaining TTL. `3` means this resolver will refetch in three seconds; run it again and the CNAME's `1545` counts down. The authoritative values (below) are 3600 and 60.

### NXDOMAIN versus NODATA

```
$ dig @1.1.1.1 nonexistent-label-xyz.iana.org A
;; ->>HEADER<<- opcode: QUERY, status: NXDOMAIN, id: 41578
;; flags: qr rd ra ad; QUERY: 1, ANSWER: 0, AUTHORITY: 1, ADDITIONAL: 1

;; AUTHORITY SECTION:
iana.org.  3600  IN  SOA  sns.dns.icann.org. noc.dns.icann.org.
                          2026110902 7200 3600 1209600 3600
```

The SOA's TTL (3600) and its last field, MINIMUM (3600), bound how long this NXDOMAIN is cached [@rfc2308].

```
$ dig nonexistent-label-xyz.example.com A
;; ->>HEADER<<- opcode: QUERY, status: NOERROR, id: 44277
;; flags: qr rd ra ad; QUERY: 1, ANSWER: 0, AUTHORITY: 1, ADDITIONAL: 1

;; AUTHORITY SECTION:
example.com.  1800  IN  SOA  elliott.ns.cloudflare.com. dns.cloudflare.com.
                             2421050422 10000 2400 604800 1800
```

`NOERROR` with `ANSWER: 0` and an SOA in the authority section is NODATA [@rfc2308]. This zone's servers answered NOERROR for a label that was never created, so NODATA does not prove a name exists on every provider. `dig +short` prints nothing for NXDOMAIN, NODATA and SERVFAIL alike; read the header.

### Asking the authority directly

```
$ dig @a.iana-servers.net iana.org SOA +norecurse
;; flags: qr aa; QUERY: 1, ANSWER: 1, AUTHORITY: 0, ADDITIONAL: 1
```

`+norecurse` clears RD [@dig-man]. `aa` without `ra`: an authoritative-only server. No cache sits in front of this view; it is what everyone will see once TTLs expire.

### dig +trace

`+trace` makes dig do the iterative walk itself, starting at the roots and printing each referral; it turns recursion off [@dig-man].

```
$ dig +trace +nodnssec www.github.com A
.            127618  IN  NS  a.root-servers.net.      (13 NS records)
;; Received 811 bytes from 192.168.1.254#53(192.168.1.254) in 4 ms

com.         172800  IN  NS  a.gtld-servers.net.      (13 NS records)
;; Received 839 bytes from 199.7.91.13#53(d.root-servers.net) in 18 ms

github.com.  172800  IN  NS  ns-520.awsdns-01.net.    (8 NS records)
github.com.  172800  IN  NS  dns1.p08.nsone.net.
;; Received 310 bytes from 192.54.112.30#53(h.gtld-servers.net) in 214 ms

www.github.com.  3600  IN  CNAME  github.com.
github.com.      60    IN  A      4.187.247.160
;; Received 73 bytes from 198.51.44.72#53(dns3.p08.nsone.net) in 21 ms
```

Each block is one hop: root list (from the local resolver), referral to `com.`, referral to the zone's name servers, authoritative answer. The delegation NS records carry a 172800-second (two-day) TTL, so changing a domain's name servers takes far longer to be seen than changing a 60-second A record. If a trace times out at a hop, the servers named in the previous block are the ones not answering.

### Truncation

```
$ dig @1.1.1.1 google.com TXT +noedns +ignore
;; flags: qr tc rd ra; QUERY: 1, ANSWER: 0, AUTHORITY: 0, ADDITIONAL: 0
$ dig @1.1.1.1 google.com TXT +noedns
;; Truncated, retrying in TCP mode.
;; flags: qr rd ra; QUERY: 1, ANSWER: 17, AUTHORITY: 0, ADDITIONAL: 0
;; MSG SIZE  rcvd: 1176
```

Without EDNS the 1176-byte answer cannot fit in 512 bytes [@rfc1035], so the server sets `tc`; `+ignore` suppresses dig's default TCP retry [@dig-man]. `dig +tcp` tests the TCP path alone.

### Worked example: ndots in Kubernetes

Kubernetes writes a pod's resolv.conf like this [@k8s-dns]:

```
nameserver 10.32.0.10
search <namespace>.svc.cluster.local svc.cluster.local cluster.local
options ndots:5
```

`api.stripe.com` has two dots, fewer than five, so the stub tries the three search suffixes first [@resolv-conf]: `api.stripe.com.<namespace>.svc.cluster.local`, `api.stripe.com.svc.cluster.local`, `api.stripe.com.cluster.local`, each expected to fail, and only then the name as given (the final step is widely observed glibc behaviour; the man page does not spell it out). glibc looks up A and AAAA in parallel [@resolv-conf], so one external hostname costs up to eight queries instead of two. The same file explains stalls: with the default `timeout:5`, an unresponsive first nameserver costs about five seconds before the second is tried (not an exact bound on the API call, the man page notes) [@resolv-conf].

## Failure modes

| Symptom | Likely cause | Confirm with |
|---|---|---|
| Some users see the old address after a change | Caches still inside the old TTL | `dig @their-resolver name` shows the old data with a TTL counting down; the authoritative server shows the new data |
| New name returns NXDOMAIN although the record exists | Negative answer cached before the record was created [@rfc2308] | Authoritative answers correctly; resolver returns NXDOMAIN with the SOA; wait out min(SOA TTL, MINIMUM) |
| `SERVFAIL` from every resolver | The resolver cannot get an answer from the zone's servers: they are unreachable or broken. In the 2021 Facebook outage public resolvers returned and cached SERVFAIL once the authoritative servers' routes were withdrawn [@cloudflare-fb] | `dig +trace` stalls at the last hop; `dig @ns-of-zone name +norecurse` times out |
| Lookup fails for one large record only, or only on some networks | Truncated UDP response and TCP 53 blocked [@rfc7766] | `dig +tcp` times out while small queries work; `+notcp +ignore` shows `tc` |
| First request after idle takes about 5 s | First `nameserver` unreachable, stub waits `timeout` before trying the next [@resolv-conf] | `dig @first-nameserver name` times out, `dig @second-nameserver name` answers |
| Node reports `ENOTFOUND` for a valid name | `dns.lookup()` reports `ENOTFOUND` for other lookup failures as well, not only non-existence [@node-dns] | Run `dig` from the same host or container and read the real status |
| `dig` works, the app does not (or the reverse) | Different paths: dig queries the resolv.conf servers directly and ignores the search list by default [@dig-man]; `dns.lookup()` goes through the OS facilities (`/etc/hosts`, nsswitch, resolv.conf settings) [@node-dns] | Compare `dig name`, `dig +search name` and `node -e "require('dns').lookup('name',console.log)"` |
| `example.com CNAME` rejected, or mail breaks after adding a CNAME | CNAME cannot coexist with other data, including the apex SOA/NS or an MX at the same name [@rfc1034] | Inspect the zone; use an alias record or A/AAAA at the apex [@route53-alias] |

## Trade-offs

**TTL length.** A short TTL (seconds to a minute) bounds how long a bad or old answer lives and makes DNS-based failover useful, but every expiry is a cache miss on some request and ties you more closely to the authoritative servers being reachable right now. A long TTL (hours) gives fast, outage-tolerant lookups and slow corrections. Records that move want short TTLs; NS and MX records can be long.

**Negative TTL.** A long SOA MINIMUM absorbs repeated queries for absent names but slows recovery when a name is created late or deleted by mistake. RFC 2308 suggests resolvers cap it at one to three hours [@rfc2308].

**CNAME versus alias versus A at the apex.** A CNAME works with any target and any provider but costs an extra lookup when uncached and is illegal at the apex. A provider alias is apex-legal and returns addresses directly, but ties the record to that provider's targets [@route53-alias]. Hard-coded A records are portable but break when the target's addresses change.

**`dns.lookup()` versus `dns.resolve()` in Node.** `lookup` matches what every other program on the host does and honours `/etc/hosts`, at the cost of thread-pool threads during slow lookups. `resolve` is truly asynchronous and exposes TTLs (`resolve4(name, {ttl: true})`), but skips `/etc/hosts` and the OS configuration [@node-dns]. Default to `lookup` unless you have measured thread-pool contention or need record data.

## Troubleshooting

1. **Decide whether it is DNS.** From the affected host or container, run `dig name`. If dig answers correctly and fast, compare with the application's path (`dns.lookup`, which uses the OS facilities including `/etc/hosts` [@node-dns]). If they differ, read `/etc/resolv.conf` and `/etc/hosts` on that host.
2. **Read the status, not the answer section.** NOERROR with answers: resolution works; look at connectivity instead. NXDOMAIN: the name does not exist as far as this resolver knows. NOERROR with no answer: wrong record type (asking AAAA of an IPv4-only name is normal). SERVFAIL: the resolver failed to get an answer. Timeout: the resolver itself is unreachable.
3. **Change the resolver.** `dig @1.1.1.1 name` versus your default. Different results mean a resolver-side cause: its cache, split DNS (different answers depending on who asks [@rfc9499]), or the resolver's own health.
4. **Ask the authority.** `dig NS zone`, then `dig @each-ns name +norecurse`. Check for `aa` and compare every name server; `dig +nssearch zone` prints each one's SOA so you can compare serials [@dig-man]. If the authority is right and the resolver is wrong, it is a cache: read the TTL and wait, or flush a resolver you control.
5. **Walk the delegation.** `dig +trace name` when authoritative servers do not answer or NS records look wrong. Stopping at the TLD hop points at delegation or registrar settings ([DNS operations](topic:dns-operations)).
6. **Check client caches last.** If resolvers are correct but one client is not: flush the OS cache (`resolvectl flush-caches` on systemd-resolved [@systemd-resolved]), restart the browser or process, and check for long-lived connections.
7. **If it is slow rather than wrong.** Query each `nameserver` from resolv.conf individually; count search-list expansions against `ndots`; test `dig +tcp` to rule out blocked TCP 53.

## Related topics

- [UDP](topic:udp): the default transport and why message size matters.
- [DNS operations](topic:dns-operations): publishing rather than resolving: delegation design, DNSSEC, traffic steering.
- [CDN](topic:cdn) and [Anycast and global traffic](topic:anycast-global-traffic): both lean on DNS answers and on how name servers are reached.
- [Timeouts and retries](topic:timeouts-retries): DNS time is part of every connect budget.
- Case study: [Facebook, 4 October 2021](case:facebook-2021-bgp-dns-outage).

Defer: DNSSEC validation internals, zone transfer mechanics (AXFR/IXFR), and the details of DoH and DoT deployment.
