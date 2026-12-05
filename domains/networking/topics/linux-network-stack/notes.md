---
domain: networking
topic: linux-network-stack
type: notes
title: The Linux network stack
updated: 2026-12-02
references:
  - id: kernel-scaling
    title: "Scaling in the Linux Networking Stack"
    url: https://www.kernel.org/doc/html/latest/networking/scaling.html
    org: Linux kernel
    accessed: 2026-12-02
    section: "RSS; RPS; RFS; XPS"
    kind: official-docs
  - id: kernel-napi
    title: "NAPI (Linux kernel documentation)"
    url: https://www.kernel.org/doc/html/latest/networking/napi.html
    org: Linux kernel
    accessed: 2026-12-02
    section: "Driver API; Softirq mitigation"
    kind: official-docs
  - id: kernel-ip-sysctl
    title: "IP Sysctl (Linux kernel documentation)"
    url: https://www.kernel.org/doc/html/latest/networking/ip-sysctl.html
    org: Linux kernel
    accessed: 2026-12-02
    section: "/proc/sys/net/ipv4/* Variables; TCP variables"
    kind: official-docs
  - id: kernel-net-sysctl
    title: "/proc/sys/net/ (Linux kernel documentation)"
    url: https://www.kernel.org/doc/html/latest/admin-guide/sysctl/net.html
    org: Linux kernel
    accessed: 2026-12-02
    section: "core"
    kind: official-docs
  - id: kernel-conntrack-sysctl
    title: "Netfilter Conntrack Sysfs variables"
    url: https://www.kernel.org/doc/html/latest/networking/nf_conntrack-sysctl.html
    org: Linux kernel
    accessed: 2026-12-02
    kind: official-docs
  - id: nft-hooks
    title: "Netfilter hooks (nftables wiki)"
    url: https://wiki.nftables.org/wiki-nftables/index.php/Netfilter_hooks
    org: Netfilter project
    accessed: 2026-12-02
    section: "Hooks; Priority within hook"
    kind: official-docs
---

## Core ideas

- Receive is interrupt-then-poll: the NIC interrupts once, the driver masks interrupts and polls in softirq with a per-poll budget [@kernel-napi].
- Packets pass fixed netfilter hooks; connection tracking and NAT are operations inside those hooks, not a separate path [@nft-hooks].
- Everything is a bounded queue or table: NIC rings, per-CPU backlog, listen queues, socket buffers, conntrack. Overflow means drops, usually silent.
- Multi-queue NICs spread work over CPUs (RSS in hardware, RPS and RFS in software, XPS on transmit) [@kernel-scaling].
- Defaults belong to the kernel version and distribution; read them from the host (practice).

## Key mechanisms

| Stage | What happens |
|---|---|
| NIC | RSS hashes headers into hardware receive queues [@kernel-scaling] |
| Driver / NAPI | Interrupt, then poll up to a budget; usually softirq context [@kernel-napi] |
| Steering | RPS queues the packet on another CPU's backlog; RFS prefers the CPU of the consuming thread [@kernel-scaling] |
| Netfilter | Local delivery: prerouting, input. Forwarded: prerouting, forward, postrouting. Local output: output, postrouting [@nft-hooks] |
| Socket | Data lands in the socket's receive buffer, bounded by tcp_rmem and autotuning [@kernel-ip-sysctl] |

Conntrack runs at priority -200 in prerouting and output, so NAT chains must use a higher priority number [@nft-hooks].

## Facts worth remembering

| Item | Value |
|---|---|
| net.ipv4.ip_local_port_range | 32768 60999 [@kernel-ip-sysctl] |
| net.core.somaxconn | 4096 (128 before Linux 5.4) [@kernel-ip-sysctl] |
| net.ipv4.tcp_syncookies | 1 [@kernel-ip-sysctl] |
| net.ipv4.ip_forward | 0 [@kernel-ip-sysctl] |
| net.ipv4.tcp_tw_reuse | 2: loopback only [@kernel-ip-sysctl] |
| net.ipv4.tcp_rmem default | 131072 bytes; max between 131072 and 32MB by RAM [@kernel-ip-sysctl] |
| net.core.rmem_max, wmem_max | 4194304 [@kernel-net-sysctl] |
| net.core.dev_weight | 64 [@kernel-net-sysctl] |
| nf_conntrack_max | defaults to nf_conntrack_buckets [@kernel-conntrack-sysctl] |
| nf_conntrack_tcp_timeout_established | 432000 s (5 days) [@kernel-conntrack-sysctl] |
| nf_conntrack_buckets | total memory / 16384 [@kernel-conntrack-sysctl] |

## Common misconceptions

- **"Conntrack is the firewall."** It is state tracking; rules decide. A full table drops new flows regardless of rules (see conntrack_max above) [@kernel-conntrack-sysctl].
- **"Raising SO_RCVBUF helps autotuning."** Setting it disables autotuning for that socket [@kernel-ip-sysctl].
- **"Defaults are the same everywhere."** somaxconn changed in 5.4 [@kernel-ip-sysctl].
- **"One flow uses all CPUs."** Hash-based steering keeps a flow on one queue and CPU [@kernel-scaling].

## Practical implications

- Count drops at each queue (NIC, backlog, listen, conntrack) before tuning any buffer.
- A NAT or proxy host with many short flows needs conntrack sized to its flow count, not its throughput.
- Raise somaxconn only together with the application's own listen backlog [@kernel-ip-sysctl].
- With one hot CPU in softirq, look at RSS indirection, RPS and IRQ affinity [@kernel-scaling].
- Large flow counts from one client hit ip_local_port_range [@kernel-ip-sysctl].

## Terminology

| Term | Meaning |
|---|---|
| NAPI | Interrupt-then-poll receive mechanism [@kernel-napi] |
| RSS / RPS / RFS / XPS | Hardware receive spreading / software receive spreading / flow-to-consumer steering / transmit queue selection [@kernel-scaling] |
| Hook | Fixed point in the packet path where netfilter chains attach [@nft-hooks] |
| Conntrack | Per-flow state table, one entry per connection, stored per direction [@kernel-conntrack-sysctl] |
| skb | Kernel packet buffer structure (not defined in the sources read) |
