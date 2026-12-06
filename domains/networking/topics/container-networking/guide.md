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
    anchors:
      - quote: "Network namespaces provide isolation of the system resources associated with networking: network devices, IPv4 and IPv6 protocol stacks, IP routing tables, firewall rules"
        supports: "A network namespace owns its devices, IP stacks, routing tables and firewall rules"
      - quote: "port numbers (sockets), and so on. In addition, network namespaces isolate the UNIX domain abstract socket namespace"
        supports: "a network namespace isolates port numbers (sockets)"
      - quote: "When a network namespace is freed (i.e., when the last process in the namespace terminates)"
        supports: "a namespace is freed when its last process terminates"
      - quote: "When a namespace is freed, the veth(4) devices that it contains are destroyed."
        supports: "Teardown: veth devices in the namespace are destroyed when it is freed"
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
    anchors:
      - quote: "Containers on the default bridge network can only access each other by IP addresses"
        supports: "Default bridge has no name resolution; containers reach each other by IP only"
      - quote: "bridge networks become unstable and inter-container communications may break when 1000 containers or more connect to a single network"
        supports: "Docker reports instability at 1000 containers or more on one bridge network"
      - quote: "the default is to make the container's port 80 available on all host addresses, IPv4 and IPv6"
        supports: "Published ports bind all host addresses, IPv4 and IPv6, when no address is given"
      - quote: "User-defined bridges provide automatic DNS resolution between containers"
        supports: "User-defined bridges give name resolution; the default bridge does not"
      - quote: "User-defined bridges provide better isolation"
        supports: "User-defined bridges give isolation; containers on the default bridge can all communicate"
      - quote: "Interface name to use when creating the Linux bridge"
        supports: "Docker creates a Linux bridge for a bridge network"
      - quote: "you can use to define your own docker0 bridge"
        supports: "docker0 is the default bridge network's bridge"
      - quote: "it specifies the address of the default bridge, which will be used as the default gateway by containers"
        supports: "The bridge is assigned the network's gateway address, used as the default route by containers"
      - quote: "The bridge network driver option com.docker.network.bridge.host_binding_ipv4 can be used to modify the default address for published ports"
        supports: "By default published ports bind all IPv4 and IPv6 addresses; narrow it with an address in the -p option or the host_binding_ipv4 option"
      - quote: "the address must be included in the container's publishing options"
        supports: "Narrow a published port with an address in the -p option (for example -p 0.0.0.0:8080:80 restricts to IPv4)"
      - quote: "The default bridge network is considered a legacy detail of Docker and is not recommended for production use"
        supports: "The docs do not recommend the default bridge for production"
  - id: docker-fw
    title: "Docker Engine documentation: Packet filtering and firewalls"
    url: https://docs.docker.com/engine/network/packet-filtering-firewalls/
    org: Docker
    accessed: 2026-12-02
    section: "Firewall backend; Docker on a router; Docker and ufw"
    kind: official-docs
    anchors:
      - quote: "Docker creates firewall rules for bridge networks. No rules are created for ipvlan , macvlan or host networking."
        supports: "Docker creates firewall rules for bridge networks only, none for ipvlan, macvlan or host"
      - quote: "Docker routes container traffic in the nat table, which means that packets are diverted before it reaches the INPUT and OUTPUT chains that ufw uses"
        supports: "Published-port traffic bypasses ufw's INPUT/OUTPUT chains"
      - quote: "it enables the sysctl settings net.ipv4.ip_forward and net.ipv6.conf.all.forwarding if they are not already enabled when it starts"
        supports: "Docker enables IP forwarding if it is not already enabled"
      - quote: "it also configures the firewall to drop forwarded packets unless they are explicitly accepted"
        supports: "Docker sets forwarding policy to drop (iptables backend) when it enables IP forwarding"
      - quote: "it will prevent your Docker host from acting as a router"
        supports: "default drop forwarding policy stops the host acting as a router"
      - quote: "it is likely to break container networking for the Docker Engine"
        supports: "Disabling Docker's iptables handling is likely to break container networking"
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

A network namespace owns its devices, IPv4 and IPv6 stacks, routing tables, firewall rules and port numbers (sockets) [@netns-man]. Two containers can both listen on port 80 because the port spaces are separate. A veth pair acts as a pipe between namespaces; whatever enters one end exits the other [@veth-man]. Teardown is automatic: when the last process exits, the namespace is freed and its veth devices are destroyed [@netns-man].

### Bridge

The host ends of the veth pairs are attached to a Linux bridge (`docker0` for the default network [@docker-bridge]). The bridge switches frames between containers at L2 (inference), and the bridge is normally assigned the network's gateway address, used as the default route [@docker-bridge]. This is the [Ethernet and ARP](topic:ethernet-arp) behaviour you already know, inside one host. Bridge networks connect containers on the same host only [@docker-bridge].

### Packet path

The following is a derivation from the cited facts, not a quote from one source.

```
container eth0 -> veth -> bridge -> host routing
   -> masquerade (src = host IP) -> host NIC -> internet
reply: conntrack reverses the rewrite -> bridge -> veth -> eth0
```

Outbound masquerading means external devices see only the host's address [@docker-bridge]. With the default iptables backend, Docker enables IP forwarding if it is not already enabled and configures the firewall to drop forwarded packets unless they are explicitly accepted, which stops the host acting as a router [@docker-fw]. This is [NAT](topic:nat) applied on the host.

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
| No outbound traffic | Forwarding or masquerade disabled, e.g. Docker's iptables handling turned off, which is likely to break container networking [@docker-fw] | `sysctl net.ipv4.ip_forward`, nat rules |
| Instability with very many containers on one bridge | Reported when 1000 containers or more connect to a single bridge network [@docker-bridge] | Count attached containers |

## Trade-offs

- **bridge vs host:** host mode removes network isolation between the container and the host [@docker-drivers]; it also removes the bridge and NAT hop, and port clashes become host-wide (inference: the host's port space is shared).
- **macvlan/ipvlan vs bridge:** the container appears as a physical device on your network [@docker-drivers] (inference: so no NAT), but Docker creates no firewall rules for them [@docker-fw].
- **Docker-managed rules vs your own:** Docker says you should not modify the rules it creates; disabling them stops most rule creation and is likely to break networking [@docker-fw].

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
