---
domain: networking
topic: container-networking
type: guide
title: Container networking
updated: 2026-12-02
references:
  - id: netns-man
    title: "network_namespaces(7) - Linux manual page"
    url: https://man7.org/linux/man-pages/man7/network_namespaces.7.html
    org: man7.org (Linux man-pages)
    accessed: 2026-12-02
    kind: official-docs
  - id: veth-man
    title: "veth(4) - Linux manual page"
    url: https://man7.org/linux/man-pages/man4/veth.4.html
    org: man7.org (Linux man-pages)
    accessed: 2026-12-02
    kind: official-docs
  - id: docker-bridge
    title: "Docker Engine documentation: Bridge network driver"
    url: https://docs.docker.com/engine/network/drivers/bridge/
    org: Docker
    accessed: 2026-12-02
    section: "Differences between user-defined bridges and the default bridge; Default host binding address"
    kind: official-docs
  - id: docker-fw
    title: "Docker Engine documentation: Packet filtering and firewalls"
    url: https://docs.docker.com/engine/network/packet-filtering-firewalls/
    org: Docker
    accessed: 2026-12-02
    section: "Firewall backend; Docker and ufw"
    kind: official-docs
  - id: docker-drivers
    title: "Docker Engine documentation: Network drivers"
    url: https://docs.docker.com/engine/network/drivers/
    org: Docker
    accessed: 2026-12-02
    kind: official-docs
---

## Why it matters

A container has no network magic: it is a process in a separate network namespace, wired to the host by a virtual cable. Knowing that explains why two containers cannot reach each other by name on the default network, why a "private" port is exposed to the internet, and why a firewall rule appears to be ignored.

## The 80/20

- Isolation is a **network namespace**: separate interfaces, routing table, firewall rules and port space [@netns-man].
- Connectivity is a **veth pair** from the container to the host [@veth-man], usually attached to a bridge.
- Outbound traffic is **masqueraded**; inbound works only through a **published port** [@docker-bridge].
- **User-defined bridges** give name resolution and isolation; the default bridge does not [@docker-bridge].
- Docker programs the firewall itself, so host firewall front ends can be bypassed [@docker-fw].

Defer: macvlan and ipvlan, overlay networks, IPv6 specifics, CNI plugins (see [Kubernetes networking](topic:kubernetes-networking)).

## How it works

### Namespace and veth

A network namespace owns its devices, IPv4 and IPv6 stacks, routing tables, firewall rules and socket port numbers [@netns-man]. Two containers can both listen on port 80 because the port spaces are separate. A veth pair acts as a pipe between namespaces; whatever enters one end exits the other [@veth-man]. Teardown is automatic: when the last process exits, the namespace is freed and its veth devices are destroyed [@netns-man].

### Bridge

The host ends of the veth pairs are attached to a Linux bridge (`docker0` for the default network [@docker-bridge]). The bridge switches frames between containers at L2, and its own address is the containers' default gateway. This is the [Ethernet and ARP](topic:ethernet-arp) behaviour you already know, inside one host. Bridge networks connect containers on the same host only [@docker-bridge].

### Packet path

The following is a derivation from the cited facts, not a quote from one source.

```
container eth0 -> veth -> bridge -> host routing
   -> masquerade (src = host IP) -> host NIC -> internet
reply: conntrack reverses the rewrite -> bridge -> veth -> eth0
```

Outbound masquerading means external devices see only the host's address [@docker-bridge]. Docker enables IP forwarding and sets the forwarding policy to drop unless traffic is explicitly accepted, so the host does not become an open router [@docker-fw]. This is [NAT](topic:nat) applied on the host.

### Port publishing

With `-p HOST:CONTAINER`, the host port is reachable from outside on the host's addresses [@docker-bridge]. By default it binds all IPv4 and IPv6 addresses; narrow it with an address in the option (`-p 127.0.0.1:8080:80`) or the `com.docker.network.bridge.host_binding_ipv4` option [@docker-bridge]. The mechanism is destination rewriting to the container's IP (derivation; the cited pages do not describe it). Docker's firewall pages state that published-port traffic is routed in the nat table, ahead of the INPUT and OUTPUT chains that ufw uses [@docker-fw].

### Drivers

| Driver | Meaning |
|---|---|
| bridge | Default; containers on one host [@docker-drivers] |
| host | Uses the host's network directly, no isolation [@docker-drivers] |
| none | No connectivity to host or other containers [@docker-drivers] |
| overlay | Spans Docker daemons [@docker-drivers] |
| macvlan / ipvlan | Container appears on the physical network (own MAC for macvlan) [@docker-drivers] |

Docker manages firewall rules for bridge networks only [@docker-fw].

### Default vs user-defined bridge

On the default bridge, containers reach each other by IP only; user-defined bridges add name or alias resolution, limit communication to attached containers, allow live connect and disconnect, and take per-network settings such as MTU [@docker-bridge]. The docs do not recommend the default bridge for production [@docker-bridge].

## Practical examples

Commands below show the shape; values are examples, not a capture.

```
# Two namespaces joined by a veth pair (syntax per veth(4))
ip netns add c1
ip link add veth-host type veth peer name veth-c1 netns c1
ip link set veth-host up
ip -n c1 link set veth-c1 up
# Find which host veth belongs to a container interface
ethtool -S veth-host     # shows peer_ifindex
```

The `ip link add ... type veth peer name ...` and `peer_ifindex` lookup follow the man page [@veth-man]. Addresses, routes and masquerade rules are the remaining steps; the guide does not show them because no source opened here lists them.

```
docker network create app
docker run -d --network app --name db postgres
docker run --rm --network app curlimages/curl curl -s http://db:5432   # name resolves
docker run -d -p 127.0.0.1:8080:80 nginx                               # loopback only
```

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| `could not resolve host` between containers | Both on the default bridge, which has no name resolution [@docker-bridge] | `docker network inspect bridge` |
| Database reachable from the internet | `-p 5432:5432` binds all addresses [@docker-bridge]; ufw does not filter it [@docker-fw] | Scan the host IP; list nat rules |
| Containers cannot reach an internal range | Bridge subnet overlaps it (see [IP addressing](topic:ip-addressing)) | Compare `docker network inspect` subnet with routes |
| No outbound traffic | Forwarding or masquerade disabled, e.g. Docker's iptables handling turned off, which usually breaks container networking [@docker-fw] | `sysctl net.ipv4.ip_forward`, nat rules |
| Instability with very many containers on one bridge | Reported at about 1000 or more containers per bridge [@docker-bridge] | Count attached containers |

## Trade-offs

- **bridge vs host:** host mode removes the bridge and NAT hop but also isolation, and port clashes become host-wide [@docker-drivers].
- **macvlan/ipvlan vs bridge:** the container appears directly on the network, with no NAT, but Docker does not manage firewall rules for them [@docker-fw].
- **Docker-managed rules vs your own:** editing them is discouraged; disabling them stops most rule creation and usually breaks networking [@docker-fw].

## Troubleshooting

1. `docker network inspect <net>`: subnet, gateway, attached containers.
2. Inside the container: `ip addr`, `ip route`; is the gateway the bridge address?
3. Name failure: is it the default bridge? Move to a user-defined one.
4. Outbound failure: forwarding sysctl, then nat table, then [routing](topic:ip-routing) on the host.
5. Inbound failure: is the port published, to which address, and is the process listening on all container addresses rather than container loopback?
6. Unexpected exposure: list nat rules; check the published address.

## Related topics

- [NAT](topic:nat): masquerading and destination rewriting.
- [Ethernet and ARP](topic:ethernet-arp): the bridge is a software switch.
- [Sockets and ports](topic:sockets-ports): per-namespace port space.
- [Kubernetes networking](topic:kubernetes-networking): the same primitives with CNI.

Defer: overlay, macvlan internals, nftables rule layouts.
