---
domain: networking
topic: sockets-ports
type: notes
title: Ports, sockets and the connection tuple
updated: 2026-12-03
references:
  - id: rfc6056
    title: "RFC 6056: Recommendations for Transport-Protocol Port Randomization"
    url: https://www.rfc-editor.org/rfc/rfc6056
    org: IETF
    published: 2011-01
    accessed: 2026-12-03
    section: "1 Introduction; 2.1 Traditional Ephemeral Port Range; 2.2 Ephemeral Port Selection; 2.3 Collision of instance-ids; 3.2 Ephemeral Port Number Range"
    kind: spec
    anchors:
      - quote: "The Dynamic and/or Private Ports, 49152 through 65535"
        supports: "IANA dynamic range is 49152-65535"
  - id: linux-ip7
    title: "ip(7) - Linux manual page"
    url: https://man7.org/linux/man-pages/man7/ip.7.html
    org: Linux man-pages
    accessed: 2026-12-03
    section: "Address format; Special and reserved addresses; Notes on privileged ports"
    kind: official-docs
    anchors:
      - quote: "The port numbers below 1024 are called privileged ports"
        supports: "Ports below 1024 are privileged"
  - id: linux-socket7
    title: "socket(7) - Linux manual page"
    url: https://man7.org/linux/man-pages/man7/socket.7.html
    org: Linux man-pages
    accessed: 2026-11-30
    section: "SO_REUSEADDR; SO_REUSEPORT"
    kind: official-docs
    anchors:
      - quote: "SO_REUSEPORT (since Linux 3.9)"
        supports: "SO_REUSEPORT since Linux 3.9"
  - id: linux-bind2
    title: "bind(2) - Linux manual page"
    url: https://man7.org/linux/man-pages/man2/bind.2.html
    org: Linux man-pages
    accessed: 2026-11-30
    section: "Description; Errors"
    kind: official-docs
    anchors:
      - quote: "upon attempting to bind to an ephemeral port, it was determined that all port numbers in the ephemeral port range are currently in use"
        supports: "Binding port 0 fails with EADDRINUSE when the whole ephemeral range is in use"
      - quote: "the address is protected, and the user is not the superuser"
        supports: "EACCES on bind to a protected (privileged) port"
      - quote: "the requested address was not local"
        supports: "EADDRNOTAVAIL on bind when the address is not on a local interface"
  - id: linux-accept2
    title: "accept(2) - Linux manual page"
    url: https://man7.org/linux/man-pages/man2/accept.2.html
    org: Linux man-pages
    accessed: 2026-11-30
    section: "Return value; Errors; accept4()"
    kind: official-docs
  - id: linux-getrlimit2
    title: "getrlimit(2) - Linux manual page"
    url: https://man7.org/linux/man-pages/man2/getrlimit.2.html
    org: Linux man-pages
    accessed: 2026-11-30
    section: "RLIMIT_NOFILE; prlimit"
    kind: official-docs
  - id: linux-ip-sysctl
    title: "IP Sysctl - The Linux Kernel documentation"
    url: https://docs.kernel.org/networking/ip-sysctl.html
    org: Linux kernel
    accessed: 2026-12-03
    section: "ip_local_port_range; ip_local_reserved_ports; ip_unprivileged_port_start; ip_autobind_reuse; somaxconn"
    kind: official-docs
    anchors:
      - quote: "The default values are 32768 and 60999 respectively"
        supports: "Linux ephemeral range 32768-60999"
      - quote: "Defaults to 4096. (Was 128 before linux-5.4)"
        supports: "somaxconn default 4096 (128 before 5.4)"
  - id: node-net
    title: "Node.js v22 documentation: Net"
    url: https://nodejs.org/docs/latest-v22.x/api/net.html
    org: OpenJS Foundation
    accessed: 2026-11-30
    section: "server.listen(); socket.connect()"
    kind: official-docs
    anchors:
      - quote: "The default value of this parameter is 511 (not 512)"
        supports: "Node listen backlog 511"
---

## Core ideas

- A connection is identified by its 5-tuple: protocol, source address, source port, destination address, destination port [@rfc6056]. A listening port is not "used up" by a connection; only a duplicate tuple is a conflict.
- A **listening socket** and a **connected socket** are different kernel objects. `accept()` returns a new descriptor for the connected socket and leaves the listener unaffected [@linux-accept2].
- Servers are limited by file descriptors and queues. Clients are limited by ephemeral ports per destination.
- `bind()` picks which local address and port you receive on. `0.0.0.0`/`::` means all interfaces, and it is the usual cause of "works locally, unreachable remotely" (or the reverse, exposed by accident).
- Everything here is per implementation. Defaults below are Linux.

## Key mechanisms

- **Server side**: `socket` → `bind` → `listen` → `accept` (loop). Queue behaviour is in [TCP deep dive](topic:tcp).
- **Client side**: `connect()` on an unbound socket gets a random free local port; ip(7) gives its local address as `INADDR_ANY` at that point [@linux-ip7].
- **Port 0** in `bind` means "choose an ephemeral port"; if the whole range is taken, `bind` fails with `EADDRINUSE` [@linux-bind2].
- **One socket per bound pair**: only one IP socket may be bound to a given local (address, port) [@linux-ip7]. `SO_REUSEADDR` and `SO_REUSEPORT` relax this differently.
- **Descriptors**: each connection costs one descriptor; `RLIMIT_NOFILE` caps them and failures return `EMFILE` [@linux-getrlimit2].

## Facts worth remembering

| Fact | Value | Source |
|---|---|---|
| Linux ephemeral range | 32768–60999 (28232 ports) | [@linux-ip-sysctl] |
| IANA dynamic range | 49152–65535 | [@rfc6056] |
| Privileged ports | below 1024 by default; `ip_unprivileged_port_start` per network namespace | [@linux-ip-sysctl] |
| Bind to a privileged port | needs `CAP_NET_BIND_SERVICE` | [@linux-ip7] |
| Node `listen()` backlog | 511 | [@node-net] |
| `somaxconn` | 4096 (128 before Linux 5.4) | [@linux-ip-sysctl] |
| Node default listen host | `::` if IPv6 is available, else `0.0.0.0` | [@node-net] |
| `SO_REUSEPORT` | since Linux 3.9; same effective UID; set on every socket before `bind` | [@linux-socket7] |

## Common misconceptions

- **"Port 443 allows 65 535 connections."** The server's port is half the tuple. Each distinct client address/port gives a new tuple.
- **"The limit is per server."** For a client, it is per (source IP, destination IP, destination port): another destination reuses the same local ports.
- **"`SO_REUSEADDR` lets two servers share a port."** On Linux a bind succeeds unless an active listening socket holds the address, so it mainly allows restarting over TIME-WAIT. Load sharing is `SO_REUSEPORT` [@linux-socket7].
- **"Listening on localhost and on 0.0.0.0 are similar."** They differ in who can reach you, and with an active wildcard listener on a port, no other address can bind that port, even with `SO_REUSEADDR` [@linux-socket7].

## Practical implications

- Set the bind address deliberately; in containers, bind to the wildcard.
- Pool outbound connections; churn to one destination eats ephemeral ports.
- Raise `RLIMIT_NOFILE` for the service, not just the shell, and watch usage.
- Alert on accept-queue depth, not only on errors.
- Do not widen the ephemeral range casually: it must stay above `ip_unprivileged_port_start` and exclude ports your services listen on [@linux-ip-sysctl].

## Terminology

| Term | Definition |
|---|---|
| 5-tuple | Protocol plus both addresses and ports; the connection identity |
| [Ephemeral port](glossary:ephemeral-port) | Kernel-assigned local port |
| Listening socket | Bound socket in LISTEN state that only produces connections |
| Wildcard address | `0.0.0.0` or `::`: all local addresses |
| [Connected UDP socket](glossary:connected-udp-socket) | UDP socket with a default peer |
| [File descriptor limit](glossary:file-descriptor-limit) | Per-process cap on open descriptors |
