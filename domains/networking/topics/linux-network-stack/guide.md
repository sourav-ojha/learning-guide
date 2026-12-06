---
domain: networking
topic: linux-network-stack
type: guide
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
    anchors:
      - quote: "a value of 65536 for rps_sock_flow_entries works fairly well on a moderately loaded server"
        supports: "RFS: docs suggest 65536 for rps_sock_flow_entries on a moderately loaded server"
      - quote: "sending all packets from the same flow to the same CPU"
        supports: "hash-based steering keeps one flow on one CPU"
      - quote: "the packet is queued to the tail of that CPU's backlog queue"
        supports: "RPS/RFS queue packets on the target CPU's own backlog queue (per-CPU)"
      - quote: "Once a CPU's input packet queue exceeds half the maximum queue length (as set by sysctl net.core.netdev_max_backlog)"
        supports: "net.core.netdev_max_backlog sets the maximum length of the per-CPU input packet queue"
  - id: kernel-napi
    title: "NAPI (Linux kernel documentation)"
    url: https://www.kernel.org/doc/html/latest/networking/napi.html
    org: Linux kernel
    accessed: 2026-12-02
    section: "Driver API; Softirq mitigation"
    kind: official-docs
    anchors:
      - quote: "drivers should keep the interrupts masked after scheduling the NAPI instance"
        supports: "driver keeps further interrupts masked while NAPI polls"
      - quote: "hardirq -> softirq -> NAPI poll"
        supports: "interrupt-driven receive runs hardirq, then softirq, then NAPI poll"
  - id: kernel-ip-sysctl
    title: "IP Sysctl (Linux kernel documentation)"
    url: https://www.kernel.org/doc/html/latest/networking/ip-sysctl.html
    org: Linux kernel
    accessed: 2026-12-02
    section: "/proc/sys/net/ipv4/* Variables; TCP variables"
    kind: official-docs
    anchors:
      - quote: "The default values are 32768 and 60999 respectively"
        supports: "ip_local_port_range default 32768 to 60999"
      - quote: "It should not be changed without advice/request of technical experts"
        supports: "tcp_tw_reuse: docs warn against changing it without expert advice"
      - quote: "Forward Packets between interfaces."
        supports: "ip_forward enables forwarding between interfaces; default 0 (disabled)"
      - quote: "syncookies seriously violate TCP protocol, do not allow to use TCP extensions"
        supports: "The syncookie fallback does not allow use of TCP extensions"
      - quote: "Send out syncookies when the syn backlog queue of a socket overflows."
        supports: "When the SYN backlog overflows, tcp_syncookies=1 (default) sends cookies"
  - id: kernel-net-sysctl
    title: "/proc/sys/net/ (Linux kernel documentation)"
    url: https://www.kernel.org/doc/html/latest/admin-guide/sysctl/net.html
    anchors:
      - quote: "a polling cycle may not exceed netdev_budget_usecs microseconds, even if netdev_budget has not been exhausted"
        supports: "netdev_budget and netdev_budget_usecs bound one polling cycle"
      - quote: "Maximum number of packets, queued on the INPUT side, when the interface receives packets faster than kernel can process them"
        supports: "netdev_max_backlog caps the input-side queue"
      - quote: "Will increase power usage. Default: 0 (off)"
        supports: "busy_poll default 0, higher power use"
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
    anchors:
      - quote: "added to the table twice -- once for the original direction and once for the reply direction"
        supports: "conntrack entries are stored twice, once per direction"
      - quote: "nf_conntrack_tcp_timeout_established - INTEGER (seconds) default 432000 (5 days)"
        supports: "Established TCP conntrack entries live 5 days by default"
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
      - quote: "Connection tracking adds new tracked connections at final step in input & postrouting hooks"
        supports: "Conntrack confirms new entries at the end of input and postrouting"
---

## Why it matters

Every Linux server, container host, NAT gateway and Kubernetes node moves packets through the same kernel path. Most production network symptoms on a host are bounded resources overflowing: conntrack full, accept queue full, ephemeral ports exhausted, one CPU saturated by softirq. This guide gives the path and the limit at each stage.

## The 80/20

1. **The path has five stages**: NIC queue, NAPI poll, netfilter hooks, routing decision, socket buffer. Transmit mirrors it.
2. **Netfilter has five main hooks in a fixed order** (plus a per-interface ingress hook); which of the five a packet crosses depends on whether it is local, forwarded or locally generated [@nft-hooks].
3. **Conntrack is state, not policy.** Its table is finite (`nf_conntrack_max`) [@kernel-conntrack-sysctl]; when full, new flows fail whatever your rules say (inference).
4. **Each queue has a limit and a drop symptom.** Find which one is overflowing before tuning.
5. **Work spreads per flow, not per packet**: one flow stays on one queue and CPU [@kernel-scaling].
6. **Read your own defaults.** They vary by kernel version and distribution.

Defer: XDP and tc (see [eBPF and XDP](topic:ebpf-xdp)), offloads (GRO/GSO/TSO), busy polling, IPVS, per-namespace sysctl semantics.

## How it works

### Receive: NIC to softirq

A multi-queue NIC hashes packet headers (RSS) into several hardware receive queues, each with its own interrupt, so different CPUs handle different flows [@kernel-scaling]. On an interrupt, the driver schedules a NAPI instance; drivers should keep further interrupts masked while it polls, and the poll function is given a budget capping receive work per call and is polled again while work remains [@kernel-napi]. In normal interrupt-driven operation the path is hardirq, then softirq, then NAPI poll [@kernel-napi]. System-wide, `netdev_budget` and `netdev_budget_usecs` bound one polling cycle, whichever limit hits first [@kernel-net-sysctl].

If the NIC cannot be drained fast enough, the ring fills and the NIC drops (counted in `ethtool -S`, driver-specific). If software steering is on, `netdev_max_backlog` caps the per-CPU queue that RPS fills [@kernel-net-sysctl] [@kernel-scaling].

### Steering across CPUs

- **RSS**: hardware, per-queue. Indirection table via `ethtool --show-rxfh-indir`; IRQ affinity decides which CPU serves each queue [@kernel-scaling].
- **RPS**: software RSS; enabled per queue by writing a CPU bitmap to `rx-<n>/rps_cpus` (zero means off) [@kernel-scaling].
- **RFS**: steers to the CPU where the consuming thread runs, using `net.core.rps_sock_flow_entries`; the docs suggest 65536 for a moderately loaded server [@kernel-scaling].
- **XPS**: chooses the transmit queue per CPU via `tx-<n>/xps_cpus` [@kernel-scaling].

### Netfilter hooks and conntrack

```
 NIC -> prerouting -+-> routing -> input -> local process
                    |                          |
                    |                       output -> routing
                    +-> forward --------------+       |
                                  postrouting <-------+--> NIC
```

Paths: local delivery is prerouting then input; forwarded is prerouting, forward, postrouting; locally generated is output then postrouting [@nft-hooks]. Conntrack is a set of operations at fixed priorities inside these hooks, not a hook: it associates packets with connections at priority -200 in prerouting and output, and confirms new entries at the end of input and postrouting [@nft-hooks]. NAT chains must therefore use a priority above -200 [@nft-hooks]. Conntrack entries are stored twice, once per direction [@kernel-conntrack-sysctl].

Forwarding between interfaces is enabled by `net.ipv4.ip_forward=1`; default 0 [@kernel-ip-sysctl].

### Socket layer

A listening socket has a SYN backlog (`tcp_max_syn_backlog`, per listener, scaled with RAM from a minimum of 128) and an accept queue whose `listen()` backlog is limited by `somaxconn` [@kernel-ip-sysctl]; the application's own `listen()` argument also applies, and the smaller value wins (inference). When the SYN backlog overflows, `tcp_syncookies=1` (default) sends cookies; the docs say this fallback does not allow use of TCP extensions [@kernel-ip-sysctl]. Per-socket buffers autotune between the min and max of `tcp_rmem` / `tcp_wmem`; setting `SO_RCVBUF` or `SO_SNDBUF` turns autotuning off for that socket [@kernel-ip-sysctl]. Outbound connections take local ports from `ip_local_port_range` (default 32768 to 60999) [@kernel-ip-sysctl].

## Practical examples

Output below is illustrative (not captured), showing the shape; values are examples.

```
$ sysctl net.netfilter.nf_conntrack_count net.netfilter.nf_conntrack_max
net.netfilter.nf_conntrack_count = 240000
net.netfilter.nf_conntrack_max = 262144
$ nft list ruleset        # base chains show hook and priority
$ ss -ltn                 # Recv-Q on a LISTEN socket: current accept queue; Send-Q: its limit
$ cat /proc/net/softnet_stat   # per-CPU rows; drop and time-squeeze counters
```

Practice (derivation, not from a source): a client reaching one destination ip:port can use at most about 28232 concurrent source ports with the default range (60999 - 32768 + 1), so a proxy opening many connections to one backend can exhaust it.

## Failure modes

| Symptom | Likely cause | Confirm |
|---|---|---|
| New connections time out, existing ones fine; kernel logs "table full, dropping packet" | conntrack at max [@kernel-conntrack-sysctl] | compare nf_conntrack_count with nf_conntrack_max |
| SYNs arrive, clients retry, app idle | accept queue full: backlog or somaxconn too low [@kernel-ip-sysctl] | `ss -ltn` Recv-Q near Send-Q; `nstat` listen overflow counters |
| One CPU at 100% softirq, others idle | single flow or poor RSS spread [@kernel-scaling] | per-CPU softirq in `top`; /proc/interrupts |
| Packets lost at high rate without socket errors | ring or backlog overflow | `ethtool -S`, softnet_stat |
| Cannot open outbound connections to one host | ephemeral ports exhausted [@kernel-ip-sysctl] | `ss -tan` count per destination |
| Forwarding host drops transit traffic | ip_forward=0 [@kernel-ip-sysctl] | sysctl net.ipv4.ip_forward |

## Trade-offs

- **Bigger conntrack table**: more memory and longer hash chains; sized by flow count. Established TCP entries live 5 days by default, so stale entries accumulate if peers vanish [@kernel-conntrack-sysctl]. Lowering the timeout risks dropping idle but live connections (inference).
- **Larger socket buffer limits**: help high bandwidth-delay paths, cost memory per connection. Setting SO_RCVBUF disables autotuning for that socket [@kernel-ip-sysctl], so prefer raising the autotuning maximums (inference).
- **RPS/RFS**: help NICs with few queues; add cross-CPU interrupts [@kernel-scaling].
- **Busy polling** (`busy_poll`, `busy_read`, default 0): lower latency, higher power use [@kernel-net-sysctl].
- **tcp_tw_reuse**: kernel docs warn against changing it without expert advice [@kernel-ip-sysctl].

## Troubleshooting

1. Establish the layer: is it drops (counters), refusal, or timeouts?
2. Check host counters bottom up: `ethtool -S`, `/proc/net/softnet_stat`, `nstat`, `ss -s`.
3. Check tables: conntrack count versus max, port range versus connection count.
4. Check rules: `nft list ruleset` for hook and priority; remember conntrack runs before NAT chains [@nft-hooks].
5. Change one limit, re-measure the same counter.

## Related topics

- [Container networking](topic:container-networking): veth, bridges and NAT use these hooks and conntrack.
- [eBPF and XDP](topic:ebpf-xdp): programs attach before or beside this path.
- [TCP congestion control](topic:tcp-congestion-control): what the buffers feed.
- [Sockets and ports](topic:sockets-ports), [Packet analysis](topic:packet-analysis).

Defer offloads, IPVS and per-namespace tuning until a counter points there.
