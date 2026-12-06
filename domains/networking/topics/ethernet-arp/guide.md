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
    anchors:
      - quote: "It may be desirable to have table aging and/or timeouts. The implementation of these is outside the scope of this protocol."
        supports: "The RFC leaves cache aging/timeouts out of the protocol; they are implementation choices"
      - quote: "it probably informs the caller that it is throwing the packet away"
        supports: "On a cache miss the RFC says the outgoing packet is probably thrown away (higher layer retransmits)"
      - quote: "ares_op$REQUEST (= 1, high byte transmitted first) and ares_op$REPLY (= 2), and ares_hrd$Ethernet (= 1)"
        supports: "ARP hardware type 1 is Ethernet, opcode 1 is request, 2 is reply"
  - id: rfc5227
    title: "RFC 5227: IPv4 Address Conflict Detection"
    url: https://www.rfc-editor.org/rfc/rfc5227
    org: IETF
    author: S. Cheshire
    accessed: 2026-12-02
    section: "1.1 Conventions and Terminology; 2.1 Probing an Address; 2.4 Ongoing Address Conflict Detection and Address Defense; 3 Why Are ARP Announcements Performed Using ARP Request Packets and Not ARP Reply Packets?"
    kind: spec
    anchors:
      - quote: "a host implementing this specification MUST test to see if the address is already in use, by broadcasting ARP Probe packets"
        supports: "A host implementing RFC 5227 must probe before using an address"
      - quote: "PROBE_NUM 3 (number of probe packets) PROBE_MIN 1 second (minimum delay until repeated probe) PROBE_MAX 2 seconds (maximum delay until repeated probe)"
        supports: "3 probes spaced 1 to 2 s apart"
      - quote: "ARP Request packets are more likely to work correctly with more existing ARP implementations, some of which may not implement RFC 826 entirely correctly"
        supports: "Announcements use ARP Requests because they work with more existing implementations"
      - quote: "Unexpected unsolicited Replies may be ignored"
        supports: "Some implementations may ignore unsolicited ARP Replies"
      - quote: "This is NOT RECOMMENDED for general use"
        supports: "Broadcast ARP Replies are not recommended for general use"
      - quote: "in the worst case by no more than a factor of two"
        supports: "Broadcast ARP replies increase broadcast traffic by at most a factor of two"
      - quote: "ANNOUNCE_NUM 2 (number of Announcement packets) ANNOUNCE_INTERVAL 2 seconds (time between Announcement packets)"
        supports: "After acquiring an address a host sends 2 announcements 2 s apart"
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
    anchors:
      - quote: "base_reachable_time_ms (since Linux 2.6.12) As for base_reachable_time , but measures time in milliseconds. Defaults to 30000 milliseconds."
        supports: "Linux default base_reachable_time_ms is 30000"
      - quote: "The maximum number of attempts to resolve an address by multicast/broadcast before marking the entry as unreachable. Defaults to 3."
        supports: "Linux mcast_solicit default 3 (maximum attempts before unreachable)"
  - id: linux-bridge
    title: "bridge(8): show / manipulate bridge addresses and devices"
    url: https://man7.org/linux/man-pages/man8/bridge.8.html
    org: Linux man-pages
    accessed: 2026-12-02
    section: "bridge fdb; bridge link (learning, flood)"
    kind: official-docs
    anchors:
      - quote: "If learning if off, the bridge will end up flooding any traffic for which it has no FDB entry. By default this flag is on."
        supports: "Per-port learning is on by default; without an FDB entry traffic is flooded"
      - quote: "Controls whether unicast traffic for which there is no FDB entry will be flooded towards this given port. By default this flag is on."
        supports: "The per-port flood flag is on by default and floods unicast with no FDB entry"
      - quote: "Controls whether unicast traffic for which there is no FDB entry will be flooded towards this given port. By default this flag is on."
        supports: "Unicast flooding (on by default) sends traffic with no FDB entry to bridge ports"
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

Per the RFC, on a miss the module probably throws the outgoing packet away (a higher layer is assumed to retransmit) and broadcasts a request in which ar$tha is not set to anything in particular [@rfc826]. The receiver merges the sender's data into an existing entry before looking at the opcode, so caches update from any ARP traffic [@rfc826]. Packet fields: hardware type 1 for Ethernet, opcode 1 request, 2 reply [@rfc826].

### Cache lifetime

The RFC says aging or timeouts "may be desirable" and lists options (clear on connection failure, expire idle entries, re-verify with a direct request) without mandating any [@rfc826]. Linux documents defaults: base_reachable_time_ms defaults to 30000 ms (an entry stays valid for at least a random value between half and 1.5 times that, extended by positive feedback), retrans_time_ms to 1000 ms, and mcast_solicit, the maximum attempts to resolve by multicast/broadcast before marking the entry unreachable, to 3 [@linux-arp7]. Entry states: `reachable`, `stale` (valid but suspicious), `delay`, `probe`, `incomplete` (not yet resolved), `failed` (probes exhausted), plus administrator `permanent` entries [@ip-neighbour].

### Address conflict detection and announcements

A host implementing RFC 5227 must probe before using an address: broadcast requests with all-zero sender IP, 3 of them 1 to 2 s apart [@rfc5227]. After acquiring, it sends 2 announcements 2 s apart (sender and target IP both the address) to clear stale caches [@rfc5227]. Afterwards, an ARP packet with my IP and another MAC is a conflict; the host may stop, may defend once, or (for hosts such as routers) may defend indefinitely [@rfc5227]. RFC 5227 uses requests rather than replies for announcements because requests are more likely to work with existing ARP implementations, some of which may ignore unexpected unsolicited replies [@rfc5227].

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

- Inference from the base_reachable_time definition [@linux-arp7]: a longer neighbour reachability time means fewer probes but slower recovery from a moved IP; shorter means the reverse.
- Broadcast ARP replies detect conflicts sooner but are not recommended for general use and increase broadcast traffic by at most a factor of two [@rfc5227].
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
