---
domain: networking
topic: ebpf-xdp
type: notes
title: eBPF and XDP for networking
updated: 2026-12-02
references:
  - id: kernel-verifier
    title: "eBPF verifier (Linux kernel documentation)"
    url: https://docs.kernel.org/bpf/verifier.html
    org: Linux kernel
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "First step does DAG check to disallow loops and other CFG validation"
        supports: "Verifier step 1: DAG check disallows loops"
      - quote: "In cls_bpf and act_bpf programs the verifier allows direct access to the packet data via skb->data and skb->data_end pointers"
        supports: "Direct packet access in cls_bpf/act_bpf programs is via skb->data and skb->data_end"
      - quote: "the program author did check if (skb->data + 14 > skb->data_end) goto err"
        supports: "Direct packet access is allowed only after the program checks skb->data + n against skb->data_end (example, cls_bpf)"
  - id: kernel-maps
    title: "BPF maps (Linux kernel documentation)"
    url: https://docs.kernel.org/bpf/maps.html
    org: Linux kernel
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "provide generic storage of different types for sharing data between kernel and user space"
        supports: "Maps share data between kernel and user space"
  - id: cilium-bpf-progtypes
    title: "BPF and XDP Reference Guide: Program Types (Cilium documentation)"
    url: https://docs.cilium.io/en/stable/reference-guides/bpf/progtypes/
    org: Cilium
    accessed: 2026-12-02
    section: "XDP; tc (traffic control)"
    kind: official-docs
    volatility: fast
    verify_by: 2027-06-01
    anchors:
      - quote: "It runs the BPF program at the earliest possible point in software, namely at the moment the network driver receives the packet"
        supports: "XDP is the earliest driver hook"
      - quote: "the driver just picked up the packet from its receive rings, without having done any expensive operations such as allocating an skb"
        supports: "At XDP the driver has just taken the packet from the receive rings, before skb allocation"
      - quote: "without having pushed the packet into the GRO engine"
        supports: "XDP runs before the packet enters the GRO engine"
      - quote: "as opposed to ingress only in the case of XDP"
        supports: "XDP is ingress only"
      - quote: "will not operate at the performance rate of the native or offloaded modes"
        supports: "Generic XDP is not fast"
  - id: cilium-routing
    title: "Routing (Cilium documentation)"
    url: https://docs.cilium.io/en/stable/network/concepts/routing/
    org: Cilium
    accessed: 2026-12-02
    kind: official-docs
    volatility: fast
    verify_by: 2027-06-01
    anchors:
      - quote: "When no configuration is provided, Cilium automatically runs in this mode as it is the mode with the fewest requirements"
        supports: "Tunnel (VXLAN or Geneve) is the Cilium default mode"
---

## Core ideas

- eBPF programs are loaded into the kernel and attached to hooks; the verifier gates what loads [@kernel-verifier].
- The verifier decides at load time whether a program is safe: loops rejected, pointer types and memory access checked [@kernel-verifier].
- Programs share state with user space through maps [@kernel-maps].
- XDP runs first, in the driver, before an skb exists; tc runs later with an skb and covers egress too [@cilium-bpf-progtypes].
- Most engineers meet eBPF through a product (a CNI, load balancer or observability agent), not by writing programs.

## Key mechanisms

| Hook | Where | Sees | Direction |
|---|---|---|---|
| XDP | Driver receive path, before skb allocation and GRO [@cilium-bpf-progtypes] | raw packet (xdp_buff) | ingress only |
| tc (cls_bpf) | After skb exists; via clsact [@cilium-bpf-progtypes] | sk_buff with metadata | ingress and egress |

- XDP verdicts: DROP, PASS (to the stack), TX (same NIC), REDIRECT (other NIC or CPU), ABORTED (drop plus tracepoint) [@cilium-bpf-progtypes].
- tc verdicts include TC_ACT_OK, TC_ACT_SHOT (drop), TC_ACT_REDIRECT [@cilium-bpf-progtypes].
- XDP modes: native (driver), offloaded (NIC), generic (slower, for development) [@cilium-bpf-progtypes].

## Facts worth remembering

| Fact | Value |
|---|---|
| Verifier step 1 | DAG check that disallows loops [@kernel-verifier] |
| Verifier step 2 | Simulates every instruction on all paths [@kernel-verifier] |
| Direct packet access (cls_bpf/act_bpf, as this page describes it) | Only after the program checks `skb->data` plus the length against `skb->data_end` [@kernel-verifier] |
| Map lookup result | Typed pointer-or-NULL; becomes a usable map-value pointer only once checked != NULL [@kernel-verifier] |
| Map types | Hash, array, LRU variants, LPM trie, XSK map, devmap, cpumap, others [@kernel-maps] |
| Cilium default mode | Tunnel (VXLAN or Geneve); native routing is opt-in [@cilium-routing] |

## Common misconceptions

- **"XDP replaces the network stack."** XDP_PASS hands the packet to it [@cilium-bpf-progtypes].
- **"Generic XDP is fast."** It runs much later and is for development [@cilium-bpf-progtypes].
- **"XDP sees egress."** Ingress only; use tc for egress [@cilium-bpf-progtypes].
- **"eBPF programs can crash the kernel."** The verifier is designed to reject unsafe programs, though verifier bugs are not covered by these sources.

## Practical implications

- You usually consume eBPF: check that your kernel version meets your CNI or agent's requirement (look it up for the specific product).
- XDP suits early drop (DDoS filtering) and L4 load balancing; tc suits policy needing skb metadata or egress.
- eBPF-based CNIs can run native routing and skip the overlay [@cilium-routing].
- Debuggability differs: rules live in maps and programs, not iptables output (practice).

## Terminology

| Term | Meaning |
|---|---|
| Verifier | Load-time safety checker [@kernel-verifier] |
| Map | Kernel/user shared storage [@kernel-maps] |
| XDP | eXpress Data Path, earliest driver hook [@cilium-bpf-progtypes] |
| tc BPF | Traffic-control classifier hook with skb context [@cilium-bpf-progtypes] |
| Helper | Kernel function a program may call (see kernel helpers page; not read) |
