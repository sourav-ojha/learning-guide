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
    anchors:
      - quote: "hardirq -> softirq -> NAPI poll"
        supports: "interrupt-driven receive: hardirq, softirq, NAPI poll"
  - id: kernel-ip-sysctl
    title: "IP Sysctl (Linux kernel documentation)"
    url: https://www.kernel.org/doc/html/latest/networking/ip-sysctl.html
    org: Linux kernel
    accessed: 2026-12-02
    section: "/proc/sys/net/ipv4/* Variables; TCP variables"
    kind: official-docs
    anchors:
      - quote: "limit of socket listen() backlog, known in userspace as somaxconn. Defaults to 4096. (was 128 before Linux-5.4)"
        supports: "somaxconn default 4096, was 128 before 5.4"
      - quote: "2 - enable for loopback traffic only"
        supports: "tcp_tw_reuse value 2 is loopback only"
      - quote: "calling setsockopt() with SO_RCVBUF disables automatic tuning of that socket's receive buffer size"
        supports: "SO_RCVBUF disables receive autotuning for that socket"
  - id: kernel-net-sysctl
    title: "/proc/sys/net/ (Linux kernel documentation)"
    url: https://www.kernel.org/doc/html/latest/admin-guide/sysctl/net.html
    org: Linux kernel
    accessed: 2026-12-02
    section: "core"
    kind: official-docs
    anchors:
      - quote: "The maximum receive socket buffer size in bytes. Default: 4194304"
        supports: "net.core.rmem_max default 4194304"
  - id: kernel-conntrack-sysctl
    title: "Netfilter Conntrack Sysfs variables"
    url: https://www.kernel.org/doc/html/latest/networking/nf_conntrack-sysctl.html
    org: Linux kernel
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "maximum number of allowed connection tracking entries. This value is set to nf_conntrack_buckets by default"
        supports: "nf_conntrack_max defaults to nf_conntrack_buckets"
      - quote: "default 432000 (5 days)"
        supports: "nf_conntrack_tcp_timeout_established 432000 s"
  - id: nft-hooks
    title: "Netfilter hooks (nftables wiki)"
    url: https://wiki.nftables.org/wiki-nftables/index.php/Netfilter_hooks
    org: Netfilter project
    accessed: 2026-12-02
    section: "Hooks; Priority within hook"
    kind: official-docs
    anchors:
      - quote: "NAT type chains must use priority > -200, which is used by conntrack hooks"
        supports: "NAT chains need a priority above -200 (conntrack)"
      - quote: "prerouting, output -200 NF_IP_PRI_CONNTRACK Connection tracking processes run early in prerouting and output hooks to associate packets with tracked connections"
        supports: "Conntrack runs at priority -200 in the prerouting and output hooks"
---

## Core ideas

- Receive is interrupt-then-poll: the NIC interrupts once, drivers should keep interrupts masked and poll with a per-poll budget; the path is hardirq, softirq, NAPI poll [@kernel-napi].
- Packets pass fixed netfilter hooks; connection tracking and NAT are operations inside those hooks, not a separate path [@nft-hooks].
- Everything is a bounded queue or table: NIC rings, per-CPU backlog, listen queues, socket buffers, conntrack. Overflow means drops, usually silent.
- Multi-queue NICs spread work over CPUs (RSS in hardware, RPS and RFS in software, XPS on transmit) [@kernel-scaling].
- Defaults belong to the kernel version and distribution; read them from the host (practice).

## Key mechanisms

| Stage | What happens |
|---|---|
| NIC | RSS hashes headers into hardware receive queues [@kernel-scaling] |
| Driver / NAPI | Interrupt, then poll up to a budget; hardirq, then softirq, then NAPI poll [@kernel-napi] |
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

- **"Conntrack is the firewall."** It is state tracking; rules decide. The table size is bounded by nf_conntrack_max [@kernel-conntrack-sysctl]; a full table drops new flows regardless of rules (inference).
- **"Raising SO_RCVBUF helps autotuning."** Setting it disables autotuning for that socket [@kernel-ip-sysctl].
- **"Defaults are the same everywhere."** somaxconn changed in 5.4 [@kernel-ip-sysctl].
- **"One flow uses all CPUs."** Hash-based steering keeps a flow on one queue and CPU [@kernel-scaling].

## Practical implications

- Count drops at each queue (NIC, backlog, listen, conntrack) before tuning any buffer.
- A NAT or proxy host with many short flows needs conntrack sized to its flow count, not its throughput.
- Raise somaxconn only together with the application's own listen backlog (inference; the docs only point to tcp_max_syn_backlog as related tuning) [@kernel-ip-sysctl].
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
