---
domain: networking
topic: ethernet-arp
type: guide
title: Ethernet, ARP and switching
updated: 2026-12-02
references:
  - id: rfc826
    title: "RFC 826: An Ethernet Address Resolution Protocol"
    url: https://www.rfc-editor.org/rfc/rfc826
    org: IETF
    author: D. Plummer
    accessed: 2026-12-02
    section: "Packet Generation; Packet Reception; Related issue"
    kind: spec
  - id: rfc5227
    title: "RFC 5227: IPv4 Address Conflict Detection"
    url: https://www.rfc-editor.org/rfc/rfc5227
    org: IETF
    author: S. Cheshire
    accessed: 2026-12-02
    section: "1.1 Conventions and Terminology; 2.1 Probing an Address; 2.4 Ongoing Address Conflict Detection and Address Defense; 3 Why Are ARP Announcements Performed Using ARP Request Packets and Not ARP Reply Packets?"
    kind: spec
  - id: ip-neighbour
    title: "ip-neighbour(8) - Linux manual page"
    url: https://man7.org/linux/man-pages/man8/ip-neighbour.8.html
    org: Linux man-pages
    accessed: 2026-12-02
    kind: official-docs
  - id: linux-arp7
    title: "arp(7): Linux ARP kernel module"
    url: https://man7.org/linux/man-pages/man7/arp.7.html
    org: Linux man-pages
    accessed: 2026-12-02
    kind: official-docs
  - id: linux-bridge
    title: "bridge(8): show / manipulate bridge addresses and devices"
    url: https://man7.org/linux/man-pages/man8/bridge.8.html
    org: Linux man-pages
    accessed: 2026-12-02
    section: "bridge fdb; bridge link (learning, flood)"
    kind: official-docs
---

## Why it matters

Between "route says next hop 10.0.0.1" and a frame leaving the NIC sits a lookup that most engineers never see until it breaks: duplicate IPs, failover that "works but the old host still gets traffic", containers on a bridge that cannot reach each other.

## The 80/20

1. A host sends to on-link destinations directly and everything else to its gateway ([IP addressing](topic:ip-addressing)); either way it needs a MAC for that next-hop IP.
2. ARP resolves it: broadcast request, unicast reply, cached [@rfc826].
3. The cache has no protocol-defined lifetime; aging is an implementation choice [@rfc826]. On Linux, entries move through states you can read [@ip-neighbour].
4. A switch forwards by MAC, learned from source addresses, and floods what it does not know [@linux-bridge]. A broadcast domain is everything a broadcast reaches.
5. Moving an IP to another machine needs the neighbours' caches updated: that is what an ARP announcement does [@rfc5227].

Defer: spanning tree, link aggregation, VLAN trunking details, and data-centre switching.

## How it works

### ARP exchange

```
A (10.0.0.5)                          B (10.0.0.9)
 cache miss for 10.0.0.9
 REQUEST (broadcast): who has 10.0.0.9? tell 10.0.0.5 --------->
 <------------- REPLY (unicast to A): 10.0.0.9 is at B's MAC
 cache: 10.0.0.9 -> B's MAC; send the held packet
```

Per the RFC, a miss discards the outgoing packet and broadcasts a request with the target hardware address unset [@rfc826]. The receiver merges the sender's data into an existing entry before looking at the opcode, so caches update from any ARP traffic [@rfc826]. Packet fields: hardware type 1 for Ethernet, opcode 1 request, 2 reply [@rfc826].

### Cache lifetime

The RFC says aging or timeouts "may be desirable" and lists options (clear on connection failure, expire idle entries, re-verify with a direct request) without mandating any [@rfc826]. Linux documents defaults: a neighbour stays reachable about 30000 ms after confirmation, requests retransmit every 1000 ms, and 3 multicast probes are sent before an entry fails [@linux-arp7]. Entry states: `reachable`, `stale` (valid but suspicious), `delay`, `probe`, `incomplete` (not yet resolved), `failed` (probes exhausted), plus administrator `permanent` entries [@ip-neighbour].

### Address conflict detection and announcements

Before using an address a host should probe: broadcast requests with all-zero sender IP, 3 of them 1 to 2 s apart [@rfc5227]. After acquiring, it sends 2 announcements 2 s apart (sender and target IP both the address) to clear stale caches [@rfc5227]. Afterwards, an ARP packet with my IP and another MAC is a conflict; the host stops, defends once, or defends indefinitely (for routers) [@rfc5227]. RFC 5227 uses requests rather than replies for announcements because some implementations may reject unsolicited replies [@rfc5227].

### Switching

A Linux bridge illustrates the model: per-port `learning` (on by default) records source MACs; dynamic forwarding entries age out after inactivity; `flood` (on by default) sends unicast with no entry to ports [@linux-bridge]. Inspect with `bridge fdb show`. Hardware switches follow the same learn-and-flood idea; I did not open an IEEE 802.1 source, so VLAN tagging details are not covered here.

## Practical examples

Commands only, output omitted because it was not captured:

```
ip neigh show                 # entries and their states
ip neigh show nud failed      # only entries whose resolution failed
ip neigh flush dev eth0       # clear dynamic entries on an interface
bridge fdb show               # MAC to port table of a Linux bridge
```

Worked reasoning (derivation, not captured): a failover moves 10.0.0.9 to a standby. Clients still cache the old MAC. Until entries leave `reachable` and re-resolve, or the standby sends an announcement, frames go to the dead NIC.

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Same-subnet host unreachable, ping to gateway fine | No ARP reply: host down, filtered, or different L2 segment | `ip neigh` shows `FAILED` or `INCOMPLETE` [@ip-neighbour] |
| Traffic goes to old host after failover | Stale cache entry | Compare MAC in `ip neigh` with the new host's MAC |
| Intermittent loss between two hosts | Duplicate IP; MAC in cache flips | Repeated `ip neigh` shows changing MAC; conflicts are by definition same IP, different sender MAC [@rfc5227] |
| Flooded traffic | Switch has no entry for the destination MAC | `bridge fdb show` on Linux bridges [@linux-bridge] |

## Trade-offs

- Longer neighbour reachability time means fewer probes but slower recovery from a moved IP; shorter means the reverse [@linux-arp7].
- Broadcast ARP replies detect conflicts sooner but may roughly double ARP broadcast traffic [@rfc5227].
- Cloud networks: platforms differ in what L2 behaviour they honour; treat shared-L2 assumptions (gratuitous ARP failover, broadcast discovery) as needing provider-specific verification. This is not sourced here.

## Troubleshooting

1. `ip route get <dst>` to find the next hop and device ([IP routing](topic:ip-routing)).
2. `ip neigh show <next-hop>`: `REACHABLE`/`STALE` with the right MAC is fine; `FAILED`/`INCOMPLETE` means the request is unanswered [@ip-neighbour].
3. Capture ARP on the interface (`tcpdump -n arp`) and check for requests with no replies, or replies from two MACs.
4. After a MAC change, flush the entry on the client and retest.

## Related topics

- [IP addressing](topic:ip-addressing): decides on-link versus gateway.
- [IP routing](topic:ip-routing): chooses the next hop that ARP resolves.
- [VPC fundamentals](topic:vpc-fundamentals) and [overlay networks](topic:overlay-networks): where the shared-L2 model stops applying.

Defer: spanning tree and link aggregation.
