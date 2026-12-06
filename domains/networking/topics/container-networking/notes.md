---
domain: networking
topic: container-networking
type: notes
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
    anchors:
      - quote: "veth devices are always created in interconnected pairs."
        supports: "veth is always created in pairs"
      - quote: "When either device is down, the link state of the pair is down."
        supports: "If either end is down the pair's link is down"
  - id: docker-bridge
    title: "Docker Engine documentation: Bridge network driver"
    url: https://docs.docker.com/engine/network/drivers/bridge/
    org: Docker
    accessed: 2026-12-02
    section: "Differences between user-defined bridges and the default bridge; Default host binding address"
    kind: official-docs
    anchors:
      - quote: "bridge networks become unstable and inter-container communications may break when 1000 containers or more connect to a single network"
        supports: "Reported limit: 1000 containers or more on one bridge network"
      - quote: "the default is to make the container's port 80 available on all host addresses, IPv4 and IPv6"
        supports: "Publish default bind is all IPv4 and IPv6 addresses"
      - quote: "is considered a legacy detail of Docker and is not recommended for production use"
        supports: "Docs advise against the default bridge in production"
      - quote: "the default is to make the container's port 80 available on all host addresses, IPv4 and IPv6"
        supports: "-p 8080:80 is local only? It binds all addresses by default"
  - id: docker-fw
    title: "Docker Engine documentation: Packet filtering and firewalls"
    url: https://docs.docker.com/engine/network/packet-filtering-firewalls/
    org: Docker
    accessed: 2026-12-02
    section: "Firewall backend; Docker and ufw"
    kind: official-docs
    anchors:
      - quote: "Docker creates firewall rules for bridge networks. No rules are created for ipvlan , macvlan or host networking."
        supports: "Rules cover bridge networks (no rules for ipvlan, macvlan, host)"
      - quote: "you should not modify the rules created by Docker"
        supports: "Docker says not to modify its rules"
      - quote: "When it does that, it also configures the firewall to drop forwarded packets unless they are explicitly accepted."
        supports: "IP forwarding. Docker enables it and sets the default forwarding policy to drop unless traffic is accepted"
  - id: docker-drivers
    title: "Docker Engine documentation: Network drivers"
    url: https://docs.docker.com/engine/network/drivers/
    org: Docker
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "The default network driver. If you don't specify a driver, this is the type of network you are creating."
        supports: "Default driver is bridge"
---

## Core ideas

- A container is a process in its own **network namespace**: its own interfaces, IP stacks, routing table, firewall rules and port-number space [@netns-man].
- A **veth pair** is a two-ended virtual cable. One end sits in the container, the other on the host [@veth-man].
- On a Docker bridge network the host ends attach to a Linux bridge; the bridge is the container's gateway and the host is its router.
- Outbound traffic is masqueraded, so outsiders see only the host IP [@docker-bridge]. Inbound needs an explicit published port.
- Docker writes the firewall rules itself, and published-port traffic is diverted before ufw's chains, so ufw may not filter it [@docker-fw].

## Key mechanisms

- **Namespace lifetime.** When the last process in a namespace exits, the namespace is freed and veth devices in it are destroyed [@netns-man].
- **veth.** Always created in pairs; a packet sent into one end arrives at the other; if either end is down the pair's link is down [@veth-man].
- **Packet path, container to internet** (derivation from the above, not a quoted sequence): container eth0, veth, bridge, host routing, source NAT to host IP, host NIC.
- **Published port, inbound** (derivation): host NIC, destination rewritten to container IP and port, forwarded through the bridge and veth.
- **Firewall backend.** iptables by default, nftables supported; rules cover bridge networks only, not ipvlan, macvlan or host [@docker-fw].
- **IP forwarding.** Docker enables it and sets the default forwarding policy to drop unless traffic is accepted [@docker-fw].

## Facts worth remembering

| Fact | Value |
|---|---|
| Default driver | bridge [@docker-drivers] |
| Default bridge interface | named `bridge` in Docker, `docker0` on the host [@docker-bridge] |
| Default bridge DNS | None between containers (IP only); user-defined bridges resolve names [@docker-bridge] |
| Publish default bind | All IPv4 and IPv6 addresses; `-p 127.0.0.1:8080:80` style narrows it [@docker-bridge] |
| Bridge scope | One Docker host only [@docker-bridge] |
| Reported limit | Bridge networks can become unstable when 1000 containers or more connect to a single network [@docker-bridge] |
| Other drivers | host, none, overlay, ipvlan, macvlan [@docker-drivers] |

## Common misconceptions

- **"Container ports are private unless I publish."** On a user-defined network peers reach every port; publishing matters for other networks and hosts [@docker-bridge].
- **"ufw protects published ports."** Published-port traffic is handled in the nat table before the chains ufw uses [@docker-fw].
- **"The default bridge is fine for production."** The docs advise against it: no name resolution, shared isolation domain [@docker-bridge].
- **"-p 8080:80 is local only."** It binds all addresses by default [@docker-bridge].

## Practical implications

- Create a user-defined bridge per application; use names, not IPs.
- Bind dev ports to loopback: `-p 127.0.0.1:8080:80`.
- Put host-level restrictions in Docker's supported hooks, not in ufw alone [@docker-fw].
- Host-mode containers have no isolation layer, and Docker does not manage their firewall rules [@docker-drivers] [@docker-fw].

## Terminology

| Term | Meaning |
|---|---|
| Network namespace | Kernel isolation unit for the network stack |
| veth pair | Two connected virtual Ethernet devices |
| Bridge | Virtual L2 switch joining the host-side veth ends |
| Masquerading | Source NAT that rewrites to the host's address |
| Published port | Host port forwarded to a container port |
