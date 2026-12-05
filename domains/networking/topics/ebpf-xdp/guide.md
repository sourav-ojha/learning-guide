---
domain: networking
topic: ebpf-xdp
type: guide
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
        supports: "Verifier rejects loops at load time (first of two steps)"
      - quote: "Either a pointer to a map value, or NULL; map accesses (see BPF maps ) return this type, which becomes a PTR_TO_MAP_VALUE when checked != NULL"
        supports: "Map lookup result is pointer-or-NULL and becomes a usable map value pointer only once checked != NULL"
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
        supports: "XDP runs in the driver at the earliest software point"
      - quote: "the driver just picked up the packet from its receive rings, without having done any expensive operations such as allocating an skb"
        supports: "At XDP the driver has just taken the packet from the receive rings, before skb allocation"
      - quote: "without having pushed the packet into the GRO engine"
        supports: "XDP runs before the packet enters the GRO engine"
      - quote: "will not operate at the performance rate of the native or offloaded modes"
        supports: "Generic XDP is slower than native or offloaded"
      - quote: "as opposed to ingress only in the case of XDP"
        supports: "XDP is ingress only; tc has ingress and egress"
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
        supports: "Cilium's encapsulation (tunnel) mode is what runs with no configuration"
---

## Why it matters

Modern Kubernetes CNIs, L4 load balancers and DDoS filters increasingly implement forwarding, policy and load balancing as eBPF programs rather than iptables rules or userspace proxies. You rarely write them, but you will operate systems built on them and need to know where they sit in the packet path and what they replace.

## The 80/20

1. **eBPF is verified in-kernel code attached to hooks.** The verifier rejects loops and unchecked memory access at load time [@kernel-verifier].
2. **XDP runs first**: in the driver, before skb allocation or GRO [@cilium-bpf-progtypes].
3. **tc runs later** with an skb, on ingress and egress [@cilium-bpf-progtypes].
4. **Verdicts are the API**: drop, pass, transmit, redirect [@cilium-bpf-progtypes].
5. **Maps hold state and configuration** shared with user space [@kernel-maps].
6. **Relevance to you** is mostly as a consumer: CNIs, load balancers, observability.

Defer: writing programs, helpers and kfuncs, BTF/CO-RE, AF_XDP, hardware offload.

## How it works

### Programs, verifier, maps

A program is compiled to eBPF bytecode and loaded; the verifier first checks the control-flow graph is acyclic (no loops), then simulates every instruction on every path while tracking register and stack state [@kernel-verifier]. Load/store instructions are allowed only with registers of valid pointer types and are bounds and alignment checked; a map lookup returns a pointer-or-NULL type that becomes usable only once checked != NULL; in cls_bpf and act_bpf programs, direct packet access is via `skb->data` and `skb->data_end`, and a read is safe only after the program has checked the range against `data_end` [@kernel-verifier]. Practical result: programs that look right but lack a check fail to load, with a verifier log.

Maps are generic storage for sharing data between kernel and user space; types include hash, array, LRU variants, LPM trie, devmap, cpumap and XSK map [@kernel-maps]. A load balancer's backend table or a policy allow-list is typically a map the control plane updates while the program keeps running (practice, not stated in the sources).

### XDP

XDP runs at the earliest software point, in the driver after the packet is taken from the receive ring, before skb allocation or GRO [@cilium-bpf-progtypes].

```
NIC -> [XDP] -> skb alloc, GRO -> [tc ingress] -> netfilter -> socket
                                        socket -> [tc egress] -> NIC
```

Verdicts: `XDP_DROP`, `XDP_PASS` to the normal stack, `XDP_TX` back out the same NIC, `XDP_REDIRECT` to another NIC or CPU, `XDP_ABORTED` (drop plus a tracepoint) [@cilium-bpf-progtypes]. Because no skb exists, rewriting packet data is cheap, which is why XDP suits load balancers that rewrite and bounce packets [@cilium-bpf-progtypes]. Modes: native (default), offloaded to a SmartNIC, and generic, which runs much later and is meant for development, not performance [@cilium-bpf-progtypes]. See [the Linux network stack](topic:linux-network-stack) for what XDP skips.

### tc BPF

tc programs get an `sk_buff` with metadata such as mark and priority, at the cost of skb allocation and parsing; they work on ingress and egress and need no driver support [@cilium-bpf-progtypes]. They run via cls_bpf in direct-action mode [@cilium-bpf-progtypes]. The two types combine: XDP for early filtering, tc for richer bidirectional work [@cilium-bpf-progtypes].

### Where you meet it

- **CNIs**: Cilium defaults to tunnel mode (VXLAN or Geneve), and offers native routing, where packets not for a local endpoint go to the kernel routing subsystem [@cilium-routing]. See [overlay networks](topic:overlay-networks).
- **Load balancers and DDoS filters**: early drop and redirect at XDP (the program-type guide lists DDoS mitigation, firewalling and load balancing, and cites Facebook's SHIV and Droplet as one production example).
- **Observability**: tools attach programs to hooks to count and trace packets; see [network observability](topic:network-observability). This guide names no specific tool; check your tool's documentation for which hooks it attaches to.

## Practical examples

Example commands only, not captured output; check `ip-link(8)` and `bpftool(8)` on your system for the exact syntax and output.

```
ip link show dev eth0          # attached XDP program, if any, appears in the output
bpftool prog list              # loaded programs and their types
bpftool map dump id 12         # inspect a map (example id)
```

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Program fails to load | Verifier rejects unchecked access or a loop [@kernel-verifier] | read the verifier log |
| XDP seems slow | Running in generic mode [@cilium-bpf-progtypes] | check attach mode on the device |
| Traffic invisible to iptables | It was dropped or redirected earlier at XDP or tc [@cilium-bpf-progtypes] | list attached programs; counters in maps |
| Egress not filtered | Only XDP attached; XDP is ingress only [@cilium-bpf-progtypes] | check tc egress hook |
| Agent fails on old kernel | Feature needs newer kernel (product-specific, check its docs) | kernel version vs requirements |

## Trade-offs

- **XDP vs tc**: speed and early drop versus skb metadata and egress [@cilium-bpf-progtypes].
- **Native vs generic XDP**: driver support needed for performance [@cilium-bpf-progtypes].
- **eBPF dataplane vs iptables**: a different mental model and debugging toolset; this guide gives no performance comparison; measure on your own workload.
- **Overlay vs native routing** in an eBPF CNI: network requirements versus overhead [@cilium-routing].

## Troubleshooting

1. Identify which hook handled the packet: XDP, tc, or neither.
2. List attached programs on the interface and their mode.
3. Inspect the relevant maps and counters.
4. Compare with what the stack sees (`tcpdump` after XDP; XDP drops never reach it, practice inference from the packet path above).
5. Check verifier logs and kernel version for load failures.

## Related topics

- [Network observability](topic:network-observability): consuming eBPF-derived data.
- [DDoS mitigation](topic:ddos-mitigation): early-drop use case.
- [Kubernetes networking](topic:kubernetes-networking): CNIs built on these hooks.
- [The Linux network stack](topic:linux-network-stack): the path XDP bypasses.

Defer program authoring until you have a product limit you cannot work around.
