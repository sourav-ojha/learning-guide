---
domain: networking
topic: sockets-ports
type: guide
title: Ports, sockets and the connection tuple
updated: 2026-12-05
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
      - quote: "the selection of ephemeral port numbers must result in a unique five-tuple"
        supports: "Ephemeral port selection must yield a unique 5-tuple"
      - quote: "they are not a replacement for cryptographic methods of protecting a transport- protocol instance"
        supports: "Port randomization is obfuscation, not cryptographic protection"
  - id: linux-ip7
    title: "ip(7) - Linux manual page"
    url: https://man7.org/linux/man-pages/man7/ip.7.html
    org: Linux man-pages
    accessed: 2026-12-05
    section: "Address format; Special and reserved addresses; Notes on privileged ports"
    kind: official-docs
    anchors:
      - quote: "Only a privileged process (on Linux: a process that has the CAP_NET_BIND_SERVICE capability in the user namespace governing its network namespace) may bind(2) to these sockets"
        supports: "Binding ports below 1024 needs CAP_NET_BIND_SERVICE on Linux"
      - quote: "only one IP socket may be bound to any given local (address, port) pair"
        supports: "A second bind to the same local (address, port) fails (EADDRINUSE)"
      - quote: "Tried to bind to an address already in use."
        supports: "EADDRINUSE meaning for a bind to an address already in use"
      - quote: "When INADDR_ANY is specified in the bind call, the socket will be bound to all local interfaces."
        supports: "INADDR_ANY (wildcard) binds all local interfaces"
      - quote: "the socket is automatically bound to a random free port or to a usable shared port with the local address set to INADDR_ANY"
        supports: "connect() on an unbound socket picks a random free port with local address INADDR_ANY"
  - id: linux-socket7
    title: "socket(7) - Linux manual page"
    url: https://man7.org/linux/man-pages/man7/socket.7.html
    org: Linux man-pages
    accessed: 2026-11-30
    section: "SO_REUSEADDR; SO_REUSEPORT"
    kind: official-docs
    anchors:
      - quote: "SO_REUSEPORT (since Linux 3.9)"
        supports: "SO_REUSEPORT requires Linux 3.9"
      - quote: "This option must be set on each socket (including the first socket) prior to calling bind(2) on the socket."
        supports: "SO_REUSEPORT must be set on every socket including the first, before bind"
      - quote: "all of the processes binding to the same address must have the same effective UID"
        supports: "SO_REUSEPORT sharers need the same effective UID (prevents port hijacking)"
      - quote: "this option was set both in the previous program that performed a bind(2) to the port and in the program that wants to reuse the port"
        supports: "On Linux both the old and new socket must set SO_REUSEADDR"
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
    accessed: 2026-12-05
    section: "RETURN VALUE; ERRORS"
    kind: official-docs
  - id: linux-sock-diag7
    title: "sock_diag(7) - Linux manual page"
    url: https://man7.org/linux/man-pages/man7/sock_diag.7.html
    org: Linux man-pages
    accessed: 2026-12-05
    section: "Response to the SOCK_DIAG_BY_FAMILY request (udiag_rqueue, udiag_wqueue)"
    kind: official-docs
    anchors:
      - quote: "For listening sockets: the backlog size"
        supports: "Send-Q on a listening socket is the backlog size"
  - id: linux-getrlimit2
    title: "getrlimit(2) - Linux manual page"
    url: https://man7.org/linux/man-pages/man2/getrlimit.2.html
    org: Linux man-pages
    accessed: 2026-12-05
    section: "DESCRIPTION; NOTES"
    kind: official-docs
    anchors:
      - quote: "the soft limit is the value that the kernel enforces for the corresponding resource"
        supports: "The soft limit is what the kernel enforces"
      - quote: "an unprivileged process may set only its soft limit to a value in the range from 0 up to the hard limit"
        supports: "A process may raise its soft limit only up to the hard limit"
      - quote: "one with the CAP_SYS_RESOURCE capability in the initial user namespace) may make arbitrary changes to either limit value"
        supports: "Raising the hard limit needs CAP_SYS_RESOURCE"
      - quote: "to exceed this limit yield the error EMFILE"
        supports: "Exceeding RLIMIT_NOFILE yields EMFILE"
      - quote: "a child process created via fork(2) inherits its parent's resource limits"
        supports: "Children inherit limits across fork"
      - quote: "Resource limits are preserved across execve"
        supports: "Limits are preserved across execve"
  - id: linux-ip-sysctl
    title: "IP Sysctl - The Linux Kernel documentation"
    url: https://docs.kernel.org/networking/ip-sysctl.html
    org: Linux kernel
    accessed: 2026-12-05
    section: "ip_local_port_range; ip_local_reserved_ports; ip_unprivileged_port_start; ip_autobind_reuse; somaxconn"
    volatility: fast
    verify_by: 2027-06-01
    kind: official-docs
    anchors:
      - quote: "The default values are 32768 and 60999 respectively"
        supports: "Linux ephemeral port range defaults to 32768-60999"
      - quote: "Privileged ports require root or CAP_NET_BIND_SERVICE in order to bind to them."
        supports: "Privileged ports need root or CAP_NET_BIND_SERVICE; boundary is ip_unprivileged_port_start"
      - quote: "It defines the first unprivileged port in the network namespace."
        supports: "ip_unprivileged_port_start is per network namespace"
      - quote: "They must not overlap with the ip_local_port_range. Default: 1024"
        supports: "ip_unprivileged_port_start defaults to 1024"
      - quote: "Enable reuse of TIME-WAIT sockets for new connections when it is safe from protocol viewpoint."
        supports: "tcp_tw_reuse: 0 disable, 1 global, 2 loopback only"
      - quote: "2 - enable for loopback traffic only It should not be changed without advice/request of technical experts. Default: 2"
        supports: "tcp_tw_reuse defaults to 2 (loopback traffic only), so it does not help off-host"
      - quote: "Must be greater than or equal to ip_unprivileged_port_start."
        supports: "Widen port range: the range must stay above privileged ports (ip_unprivileged_port_start)"
  - id: node-net
    title: "Node.js v22 documentation: Net"
    url: https://nodejs.org/docs/latest-v22.x/api/net.html
    org: OpenJS Foundation
    accessed: 2026-12-05
    section: "server.listen(); socket.connect()"
    kind: official-docs
    anchors:
      - quote: "The default value of this parameter is 511 (not 512)"
        supports: "Node listen backlog default is 511"
      - quote: "v22.12.0 The reusePort option is supported"
        supports: "Node reusePort added in 22.12"
---

## Why it matters

Two production incidents trace back here. A client service that opens a new connection per request starts failing with `EADDRNOTAVAIL` or `EADDRINUSE` at a few hundred requests per second. A server that is idle on CPU stops accepting with `EMFILE` because it ran out of descriptors. Both are limits on the **connection tuple** and on **file descriptors**, not on bandwidth. Queue overflow on the listener is covered in the [TCP deep dive](topic:tcp); this guide covers identity, binding, ports and descriptors.

## The 80/20

- A connection is identified by its 5-tuple (protocol, source and destination address and port), so one server port can hold many connections as long as each tuple is unique [@rfc6056].
- `accept()` returns a new descriptor for each connection and leaves the listener unaffected [@linux-accept2]. Every connection therefore costs a file descriptor, and hitting the per-process limit gives `EMFILE` [@linux-getrlimit2] [@linux-accept2].
- Only one IP socket may bind a given local (address, port); a second bind fails with `EADDRINUSE` [@linux-ip7] unless `SO_REUSEPORT` is used (last bullet). The bind address decides who can reach you: the wildcard binds all local interfaces [@linux-ip7], loopback only the host.
- Clients get ephemeral ports from `ip_local_port_range` (default 32768 to 60999 in current kernel documentation; check your kernel) [@linux-ip-sysctl]. Port selection must yield a unique 5-tuple [@rfc6056], so a client opening many short connections to one destination can run out.
- `SO_REUSEPORT` lets several sockets share one address and port, but it must be set on every socket including the first [@linux-socket7].

Defer: `SO_REUSEADDR` details, `ip_local_reserved_ports` and per-namespace sysctls.

## How it works

### The tuple is the identity

A transport instance is identified by protocol, source address, source port, destination address and destination port: a 5-tuple [@rfc6056]. The kernel demultiplexes each arriving segment by that tuple. This is why one server port holds thousands of connections: each client brings a different source address or port.

```
client A 10.0.0.5:51000 ----\
client A 10.0.0.5:51001 -----+--> server 10.0.1.9:443   (3 tuples)
client B 10.0.0.6:51000 ----/
```

Listening and connected sockets are separate. `accept()` returns a new descriptor for the connected socket; the listener is unaffected and keeps accepting [@linux-accept2].

### Binding: which address and port you receive on

`bind()` attaches a local address and port. Only one IP socket may be bound to a given local (address, port) pair; a second `bind` fails with `EADDRINUSE` [@linux-ip7] [@linux-bind2]. The address matters:

| Bind address | Reachable from | Typical use |
|---|---|---|
| `127.0.0.1` / `::1` | the same host only | sidecars, dev servers, admin ports |
| a specific interface address | clients that can route to that address | multi-homed hosts |
| `0.0.0.0` / `::` (wildcard) | every local interface | most services; required in containers behind a port mapping |

`INADDR_ANY` binds to all local interfaces [@linux-ip7]. In Node, omitting `host` listens on `::` when IPv6 is available and `0.0.0.0` otherwise [@node-net]. A frequent bug: a dev server bound to loopback inside a container is unreachable through a published port, because traffic arrives on the container's other interface. Conversely a database left on the wildcard is exposed to every network the host is on.

If you bind to port 0 the kernel picks an ephemeral port; Node exposes it as `server.address().port` after `listening` [@node-net] [@linux-bind2]. Binding a port below 1024 needs `CAP_NET_BIND_SERVICE`, and Linux lets you move that boundary per network namespace with `ip_unprivileged_port_start` (default 1024) [@linux-ip7] [@linux-ip-sysctl].

### Ephemeral ports on the client

A client that calls `connect()` without binding gets a random free local port, and ip(7) gives its local address as `INADDR_ANY` at that point [@linux-ip7]. `ss` shows a concrete source IP once connected (below). On Linux the pool is `net.ipv4.ip_local_port_range`, default 32768–60999 in the current kernel documentation [@linux-ip-sysctl]. The kernel documentation requires the range's start to be at or above `ip_unprivileged_port_start`, and `ip_local_reserved_ports` removes ports from automatic assignment, which is how you keep a service's fixed port from being handed out to a client socket [@linux-ip-sysctl].

Port selection must produce a **unique 5-tuple** [@rfc6056]. By that rule (our inference, not an RFC statement) the pool is not 28 232 ports per host but per (source IP, destination IP, destination port): connections to different destinations can reuse the same local port.

RFC 6056 explains why assignment is randomised: an off-path attacker must guess the client's port, so predictable sequential ports make blind attacks easier. The RFC calls this obfuscation, not cryptographic protection [@rfc6056]. That is also why you should not "fix" exhaustion by pinning source ports.

### Descriptors

Every socket is a file descriptor. `RLIMIT_NOFILE` caps the descriptor numbers a process can have; exceeding it makes the call fail with `EMFILE`. The soft limit is what the kernel enforces and a process may raise it up to the hard limit; raising the hard limit needs `CAP_SYS_RESOURCE`, and children inherit limits across `fork` and `execve` [@linux-getrlimit2]. For `accept()`, `EMFILE` means the per-process limit was reached; `ENFILE` means the system-wide limit [@linux-accept2]. The man page does not say what happens to the pending connection; test it rather than assume, and expect errors in the application log.

Limits are set by whoever started the process: a systemd unit, a container runtime or a shell `ulimit`. Check the running process, not your shell.

### Sharing a port: `SO_REUSEADDR` and `SO_REUSEPORT`

- **`SO_REUSEADDR`** relaxes `bind` validation. For IPv4 a bind succeeds unless an active listening socket holds the address, and a wildcard listener on a port blocks every other address on that port. On Linux both the old and new socket must set it [@linux-socket7]. Its practical job is restarting a server while old connections linger in TIME-WAIT; the TCP guide explains why TIME-WAIT exists. Node sets it on all its sockets [@node-net] (see the [TCP guide](topic:tcp)).
- **`SO_REUSEPORT`** (Linux 3.9) lets several sockets bind the same address and port; the kernel spreads incoming connections (TCP) or datagrams (UDP) across them. It must be set on every socket including the first, before `bind`, and all must have the same effective UID, which prevents port hijacking [@linux-socket7]. Node 22.12 added `reusePort` for TCP servers [@node-net]. Use it for one listener per worker thread or process; it is not a way to run two different services on one port.

## Practical examples

Everything below was captured on a Linux CI host (kernel defaults, iproute2 6.19, Node 24).

Kernel settings and limits:

```
$ sysctl net.ipv4.ip_local_port_range net.ipv4.ip_unprivileged_port_start net.core.somaxconn
net.ipv4.ip_local_port_range = 32768	60999
net.ipv4.ip_unprivileged_port_start = 1024
net.core.somaxconn = 4096
$ ulimit -Sn; ulimit -Hn
65536
65536
```

The sample values are from one modern kernel. `somaxconn` is 4096 from Linux 5.4 and was 128 before [@linux-ip-sysctl], so an older host shows a much smaller listen-queue cap. Other defaults can differ too.

One listening port, three client connections. Server and clients share a process here; the client ports (right column) differ, the server port is the same:

```
$ ss -tn state established '( sport = :38507 )'
Recv-Q Send-Q Local Address:Port  Peer Address:Port
0      0          127.0.0.1:38507    127.0.0.1:55010
0      0          127.0.0.1:38507    127.0.0.1:55014
0      0          127.0.0.1:38507    127.0.0.1:55024
$ ss -ltn 'sport = :38507'
State  Recv-Q Send-Q Local Address:Port  Peer Address:Port
LISTEN 2      511        127.0.0.1:38507      0.0.0.0:*
```

Note the listener: for listening sockets, `Recv-Q` is the number of pending connections and `Send-Q` is the backlog size [@linux-sock-diag7]. Here `Send-Q` 511 matches the default backlog Node passes to `listen` [@node-net], and `Recv-Q` 2 means two completed connections were waiting for `accept()` at that instant. The reason is an inference: the test ran `ss` through a synchronous call that blocked the event loop, so the process could not accept.

A second bind to the same address, and `reusePort` set only on the second socket:

```
EADDRINUSE listen EADDRINUSE: address already in use 127.0.0.1:38507
s3 EADDRINUSE
```

The second line shows the `socket(7)` rule: `SO_REUSEPORT` must be set on the first socket too, so the late joiner is refused [@linux-socket7].

**Worked capacity calculation.** Suppose one source IP calls one upstream (one IP, port 443). Usable ports: 60999 − 32768 + 1 = 28 232. If each closed connection occupies its tuple for T seconds in TIME-WAIT (see the [TCP guide](topic:tcp) for the value on your kernel), the sustainable rate of *new* connections to that upstream is about 28 232 / T per second. With T = 60 that is roughly 470/s, with every port consumed. Both numbers are arithmetic, not a measurement. In current kernel documentation `tcp_tw_reuse` defaults to 2 (loopback traffic only), so it does not help off-host [@linux-ip-sysctl]. Keep-alive pooling removes the problem; widening the range multiplies it only by a small factor.

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| `EADDRINUSE` on start | Another socket (often the previous process) holds the address:port; or a wildcard listener holds the port | `ss -ltnp 'sport = :PORT'` |
| `EADDRINUSE` or `EADDRNOTAVAIL` on `connect`, high request rate to one upstream | Ephemeral ports for that destination are used by live and TIME-WAIT connections. Bind to port 0 also fails with `EADDRINUSE` when the range is full [@linux-bind2] | `ss -tan dst UPSTREAM` counts by state; compare with range size |
| `EACCES` on `bind` | Protected address [@linux-bind2]: on Linux a port below `ip_unprivileged_port_start` without `CAP_NET_BIND_SERVICE` [@linux-ip7] [@linux-ip-sysctl] | Port number, process capabilities |
| `EADDRNOTAVAIL` on `bind` | Address is not on a local interface [@linux-bind2] | `ip addr` |
| `EMFILE` on accept or connect | Process at `RLIMIT_NOFILE` [@linux-accept2] | entries in `/proc/PID/fd` vs `/proc/PID/limits` |
| Works on host, unreachable from outside | Bound to loopback | `ss -ltn` Local Address column |
| Random service port collides with a client | Fixed service port inside the ephemeral range | Add to `ip_local_reserved_ports` [@linux-ip-sysctl] |

## Trade-offs

| Decision | Option | Cost |
|---|---|---|
| Outbound connection churn | Pool and keep alive | Needs idle-timeout handling along the path; see [connection management](topic:connection-management) |
| | Widen port range | A constant factor; must stay above privileged ports and avoid listening ports [@linux-ip-sysctl] |
| | Add source or destination addresses | Multiplies capacity; operationally heavier |
| | `tcp_tw_reuse` or abortive close | Safety trade-offs, see the [TCP deep dive](topic:tcp) before touching |
| Bind address | Wildcard | Exposed on every interface |
| | Specific address | Breaks if the address moves or in containers |
| Multi-core accept | One listener shared | Contention on one queue |
| | `SO_REUSEPORT` per worker | Kernel distributes; an overloaded worker still holds its share, and the workers need identical config |
| Descriptor limit | High soft limit | Leaks hide longer; set it with monitoring of open fds |

## Troubleshooting

1. **Read the errno.** `EADDRINUSE`, `EADDRNOTAVAIL`, `EACCES` and `EMFILE` each point to a different layer (table above). Node surfaces them as `err.code`.
2. **Server won't start:** `ss -ltnp 'sport = :PORT'` shows who holds it. If it is nothing and the port is in TIME-WAIT, check whether the runtime sets `SO_REUSEADDR`.
3. **Client errors under load:** count sockets to the suspected destination: `ss -tan dst IP:PORT | awk 'NR>1{c[$1]++} END{for(s in c) print s, c[s]}'`. A count near range size with many TIME-WAIT confirms exhaustion. Check `sysctl net.ipv4.ip_local_port_range`.
4. **Descriptor suspicion:** count the entries in `/proc/PID/fd` and compare with the "Max open files" line in `/proc/PID/limits`. Fix the limit where the process is launched. `prlimit` inspects or changes a running process [@linux-getrlimit2].
5. **Accept not keeping up:** `ss -ltn` `Recv-Q` on the listener persistently above 0, then follow the accept-queue procedure in the [TCP deep dive](topic:tcp).
6. **Unreachable service:** check the Local Address of the listener first, then firewalls and security groups.

## Related topics

- [TCP](topic:tcp): TIME-WAIT, handshake and the listen queues behind `Recv-Q`.
- [UDP](topic:udp): connected UDP sockets, and ephemeral ports for datagrams.
- [Connection management](topic:connection-management): pooling and keep-alive, the fix for most exhaustion.
- [NAT](topic:nat): NAT performs the same tuple bookkeeping on the path, with its own port limits.
- [Load balancing](topic:load-balancing): spreading tuples across backends.

Defer: BPF socket selection with `SO_REUSEPORT`, accept-queue tuning internals, and per-namespace sysctl details.
