---
domain: networking
topic: overlay-networks
type: guide
title: Overlay networks
updated: 2026-12-02
references:
  - id: rfc7348
    title: "RFC 7348: Virtual eXtensible Local Area Network (VXLAN)"
    url: https://www.rfc-editor.org/rfc/rfc7348
    org: IETF
    published: 2014-08
    accessed: 2026-12-02
    section: "1 Introduction; 4.3 Physical Infrastructure Requirements; 5 VXLAN Frame Format"
    kind: spec
    anchors:
      - quote: "this value SHOULD be used by default as the destination UDP port"
        supports: "VXLAN destination port 4789 is the IANA value that SHOULD be used by default"
      - quote: "it is RECOMMENDED that the value be in the dynamic/private port range 49152-65535"
        supports: "VXLAN source port hashed from inner headers, recommended within 49152-65535"
      - quote: "It SHOULD be transmitted as zero"
        supports: "VXLAN outer UDP checksum SHOULD be sent as zero"
      - quote: "VTEPs MUST NOT fragment VXLAN packets"
        supports: "VTEPs must not fragment VXLAN packets"
  - id: rfc8926
    title: "RFC 8926: Geneve: Generic Network Virtualization Encapsulation"
    url: https://www.rfc-editor.org/rfc/rfc8926
    org: IETF
    published: 2020-11
    accessed: 2026-12-02
    section: "3 Geneve Encapsulation Details; 4 Implementation and Deployment Considerations"
    kind: spec
    anchors:
      - quote: "This results in a minimum total Geneve header size of 8 bytes and a maximum of 260 bytes"
        supports: "Geneve header is 8 to 260 bytes in all"
      - quote: "the maximum length of options MUST be assumed as options may vary on a per-packet basis"
        supports: "Geneve tunnel MTU calculation must assume the maximum option length"
  - id: kernel-vxlan
    title: "Virtual eXtensible Local Area Networking documentation (Linux kernel)"
    url: https://www.kernel.org/doc/html/latest/networking/vxlan.html
    org: Linux kernel
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "pre-dates the IANA’s selection of a standard destination port number and uses the Linux-selected value by default"
        supports: "Linux vxlan default port differs from IANA 4789 for backward compatibility"
  - id: cilium-routing
    title: "Routing (Cilium documentation)"
    url: https://docs.cilium.io/en/stable/network/concepts/routing/
    org: Cilium
    accessed: 2026-12-02
    section: "Encapsulation; Native-Routing"
    kind: official-docs
    volatility: fast
    verify_by: 2027-06-01
    anchors:
      - quote: "(50 bytes per network packet for VXLAN)"
        supports: "VXLAN costs 50 bytes of MTU in Cilium's accounting"
---

## Why it matters

Cloud VPCs, Kubernetes CNIs and multi-tenant data centres give each tenant or pod an address space independent of the physical network. Overlays are how that is commonly done, and they explain a class of bugs: connections that hang only for large payloads, nodes that cannot reach pods, and drops that appear only when an opaque UDP port is blocked.

## The 80/20

1. **Encapsulation, not translation**: the original frame rides inside an outer Ethernet, IP and UDP header plus a small tunnel header [@rfc7348].
2. **The VNI separates networks.** 24 bits, about 16 million segments, versus 4094 VLANs [@rfc7348].
3. **MTU is the main operational cost.** VXLAN costs 50 bytes in Cilium's accounting [@cilium-routing].
4. **UDP source ports carry flow entropy**, so underlay ECMP still balances [@rfc7348] [@rfc8926].
5. **Format is not control plane.** Something must map inner addresses to endpoints [@rfc8926].
6. **Overlay is optional.** Native routing avoids it when the underlay can route pod addresses [@cilium-routing].

Defer: EVPN, multicast-based learning, hardware offload, NVGRE, encryption.

## How it works

### Why overlays exist

RFC 7348 motivates VXLAN by the 4094-VLAN limit and by tenants independently choosing MAC addresses and VLAN IDs that would collide on a shared physical network [@rfc7348]. The tunnel hides tenant addressing from the underlay, which only sees endpoint IPs.

### VXLAN

```
outer Eth | outer IP | outer UDP | VXLAN 8B | inner Ethernet frame
                        dport 4789   flags(I=1) + 24-bit VNI
```

The I flag must be 1 for a valid VNI and the remaining flag bits are reserved [@rfc7348]. The IANA-assigned destination port is 4789 and SHOULD be used by default; it SHOULD be configurable because some early implementations used other values; the source port is a hash of inner header fields, recommended within 49152-65535 [@rfc7348]. The RFC says the outer UDP checksum SHOULD be sent as zero [@rfc7348].

The Linux vxlan device is a 1-to-N interface: it learns remote endpoint IPs dynamically like a learning bridge, or takes static entries with `bridge fdb`. The kernel docs note the Linux implementation pre-dates the IANA port assignment and uses a Linux-selected default port to keep backward compatibility, and their example sets `dstport 4789` explicitly [@kernel-vxlan]. Setting `dstport` explicitly on both ends is therefore the safe way to match peers (inference). Cilium states its VXLAN mode uses UDP 8472 [@cilium-routing].

### Geneve

Geneve is a tunnel format only; unlike VXLAN it does not prescribe a control plane [@rfc8926]. Port 6081. Fixed 8-byte header: version, option length, flags, protocol type (0x6558 for Ethernet), 24-bit VNI. Options are TLVs after it, 8 to 260 bytes of Geneve header in all, and the critical-option bit tells a receiver to drop packets with options it does not understand [@rfc8926]. Receivers must validate non-zero checksums; over IPv6 the checksum MUST be generated by default, with zero allowed only under conditions the RFC lists [@rfc8926].

### Control plane

Who learns where an inner MAC or pod IP lives? Options include flood-and-learn (VXLAN's multicast scheme) and static or orchestrated programming by a CNI. The RFC text read here does not cover BGP/EVPN, so that is left out. Cilium, for instance, meshes all nodes with tunnels in default mode and requires only node-to-node reachability [@cilium-routing].

### MTU and fragmentation

VTEPs must not fragment VXLAN packets. Routers on the path may, and a destination VTEP may drop fragments. The recommended fix is raising underlay MTUs; path MTU discovery is another tool [@rfc7348]. Geneve recommends PMTUD and requires assuming the maximum option length when computing tunnel MTU [@rfc8926]. Cilium documents the VXLAN cost as 50 bytes; jumbo frames largely mitigate it [@cilium-routing].

Worked example (derivation): underlay MTU 1500, VXLAN cost 50 gives inner MTU 1450. With a Geneve option length of 0 the fixed header is the same 8 bytes as VXLAN; with up to 260 header bytes the inner MTU shrinks by up to 252 more (derivation from the stated header range).

## Practical examples

Commands below are illustrative: not captured here, values are examples.

```
# create a VXLAN device with explicit port (form from the kernel docs)
ip link add vxlan0 type vxlan id 42 dev eth1 dstport 4789
ip -d link show vxlan0         # shows id, dstport, learning
bridge fdb show dev vxlan0     # inner MAC -> remote VTEP IP
ping -M do -s 1422 10.0.0.2    # DF set; 1422 + 28 = 1450 inner MTU
```

Cilium: tunnel is the default routing mode; native routing is chosen with `routing-mode: native` and requires routable pod CIDRs [@cilium-routing].

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Small requests work, large hang | Inner MTU too big for underlay [@rfc7348] | ping with DF and varying size; compare MTUs on inner and outer interfaces |
| No cross-node pod traffic, same-node fine | Firewall blocks tunnel UDP port [@cilium-routing] | capture on node NIC for the UDP port; check security groups |
| Port mismatch between peers | Linux default differs from IANA 4789 [@kernel-vxlan] | `ip -d link show` dstport on both ends |
| Unknown VNI traffic dropped | VNI not configured at receiver | decapsulation counters, tcpdump |
| One tunnel pair saturates one path | Missing source-port entropy or weak underlay hashing | vary flows, watch per-path counters (practice) |

## Trade-offs

- **Overlay vs native routing**: overlay needs only node reachability; native has no encapsulation overhead but needs the network to route pod CIDRs, via routes or BGP [@cilium-routing].
- **VXLAN vs Geneve**: VXLAN is simpler and widely implemented; Geneve adds extensible options at variable header cost [@rfc8926].
- **Jumbo frames underlay**: largely removes MTU pain but must be consistent end to end [@cilium-routing].
- **Hardware offload**: not covered by sources read.

## Troubleshooting

1. Reproduce with DF-set pings at several sizes to separate MTU from reachability.
2. Capture on the physical NIC; confirm outer UDP port and VNI; confirm packets leave and arrive.
3. Compare dstport and VNI on both ends (`ip -d link show`).
4. Check the mapping table (`bridge fdb`) or the CNI's equivalent.
5. Check firewalls for the UDP port.

## Related topics

- [Container networking](topic:container-networking): where pod traffic enters the tunnel.
- [Kubernetes networking](topic:kubernetes-networking): CNI choice between overlay and native.
- [VPN and tunneling](topic:vpn-tunneling): same wrap idea, with security goals.
- [VPC fundamentals](topic:vpc-fundamentals): provider overlays, not detailed here.
- [ICMP and MTU](topic:icmp-mtu): the failure path for oversize packets.

Defer EVPN and offload until you run your own underlay.
