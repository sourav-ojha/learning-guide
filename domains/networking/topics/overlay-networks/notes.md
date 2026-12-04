---
domain: networking
topic: overlay-networks
type: notes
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
  - id: rfc8926
    title: "RFC 8926: Geneve: Generic Network Virtualization Encapsulation"
    url: https://www.rfc-editor.org/rfc/rfc8926
    org: IETF
    published: 2020-11
    accessed: 2026-12-02
    section: "3 Geneve Encapsulation Details; 4 Implementation and Deployment Considerations"
    kind: spec
  - id: kernel-vxlan
    title: "Virtual eXtensible Local Area Networking documentation (Linux kernel)"
    url: https://www.kernel.org/doc/html/latest/networking/vxlan.html
    org: Linux kernel
    accessed: 2026-12-02
    kind: official-docs
  - id: cilium-routing
    title: "Routing (Cilium documentation)"
    url: https://docs.cilium.io/en/stable/network/concepts/routing/
    org: Cilium
    accessed: 2026-12-02
    section: "Encapsulation; Native-Routing"
    kind: official-docs
---

## Core ideas

- An overlay wraps a tenant frame or packet in an outer IP/UDP packet so the physical network only needs IP reachability between tunnel endpoints [@rfc7348].
- A 24-bit VNI identifies the virtual network, giving about 16 million segments against the 4094-VLAN limit [@rfc7348].
- Encapsulation adds bytes. Unless physical MTUs grow or inner MTUs shrink, large packets fragment or drop [@rfc7348].
- The tunnel format is separate from the control plane that decides which endpoint holds which address [@rfc8926].

## Key mechanisms

- **VXLAN**: 8-byte header after UDP; I flag set for a valid VNI; destination UDP port 4789; source port hashed from inner fields so ECMP spreads flows, recommended range 49152-65535 [@rfc7348].
- **Geneve**: UDP port 6081; 8-byte fixed header with 24-bit VNI and protocol type, plus variable TLV options; total header 8 to 260 bytes [@rfc8926].
- **Endpoint (VTEP)**: encapsulates and decapsulates. On Linux a vxlan device is 1-to-N and learns remote endpoints like a learning bridge, or uses static FDB entries [@kernel-vxlan].
- **Source port entropy**: same inner flow, same outer source port; Geneve says the same [@rfc8926].

## Facts worth remembering

| Fact | Value |
|---|---|
| VXLAN UDP port | 4789 (IANA) [@rfc7348] |
| Linux vxlan default port | Not 4789 by default; Linux predates the assignment and keeps its own value for compatibility [@kernel-vxlan] |
| Geneve UDP port | 6081 [@rfc8926] |
| VXLAN header | 8 bytes [@rfc7348] |
| Geneve header | 8 to 260 bytes [@rfc8926] |
| VXLAN MTU cost in Cilium | 50 bytes [@cilium-routing] |
| Cilium firewall ports | UDP 8472 (VXLAN), UDP 6081 (Geneve) [@cilium-routing] |
| Outer UDP checksum | VXLAN: SHOULD be zero [@rfc7348]. Geneve over IPv6: MUST be used by default [@rfc8926] |

## Common misconceptions

- **"VXLAN is port 4789 everywhere."** Linux keeps its own default for compatibility [@kernel-vxlan]; Cilium documents UDP 8472 [@cilium-routing].
- **"VTEPs fragment oversize frames."** They MUST NOT; intermediate routers may, and the destination may drop fragments [@rfc7348].
- **"Geneve is only a new port."** Its variable options carry metadata VXLAN has no field for [@rfc8926].

## Practical implications

- Subtract the overhead from inner MTU or raise underlay MTU; a Geneve calculation must assume the maximum option length [@rfc8926].
- Allow the UDP port between nodes in security groups and firewalls [@cilium-routing].
- Native routing removes encapsulation overhead but requires the network to route pod CIDRs [@cilium-routing].
- Ping works at small sizes while large transfers stall: suspect MTU first (practice).

## Terminology

| Term | Meaning |
|---|---|
| VNI | 24-bit virtual network identifier [@rfc7348] |
| VTEP | VXLAN tunnel endpoint [@rfc7348] |
| Underlay | The physical IP network carrying the outer packets |
| Overlay | The virtual network seen by tenants or pods |
| FDB | Table mapping inner MAC to remote tunnel IP [@kernel-vxlan] |
