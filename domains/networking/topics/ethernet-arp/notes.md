---
domain: networking
topic: ethernet-arp
type: notes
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
  - id: rfc5227
    title: "RFC 5227: IPv4 Address Conflict Detection"
    url: https://www.rfc-editor.org/rfc/rfc5227
    org: IETF
    author: S. Cheshire
    accessed: 2026-12-02
    section: "1.1 Conventions and Terminology; 2.1 Probing an Address; 2.4 Ongoing Address Conflict Detection and Address Defense; 3 Why Are ARP Announcements Performed Using ARP Request Packets and Not ARP Reply Packets?"
    kind: spec
    anchors:
      - quote: "PROBE_NUM 3 (number of probe packets) PROBE_MIN 1 second (minimum delay until repeated probe) PROBE_MAX 2 seconds (maximum delay until repeated probe)"
        supports: "3 probes spaced 1 to 2 s apart"
      - quote: "wait for a random time interval selected uniformly in the range zero to PROBE_WAIT seconds"
        supports: "First probe comes after a random wait of 0 to PROBE_WAIT (1 s)"
      - quote: "PROBE_WAIT 1 second (initial random delay)"
        supports: "PROBE_WAIT is 1 second"
      - quote: "ANNOUNCE_NUM 2 (number of Announcement packets) ANNOUNCE_INTERVAL 2 seconds (time between Announcement packets)"
        supports: "2 announcements, 2 s apart"
  - id: ip-neighbour
    title: "ip-neighbour(8) - Linux manual page"
    url: https://man7.org/linux/man-pages/man8/ip-neighbour.8.html
    org: Linux man-pages
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "it does not run when no arguments are given"
        supports: "ip neigh flush with no arguments does nothing"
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
        supports: "controls forwarding of unknown unicast (default on)"
      - quote: "Controls whether a given port will learn MAC addresses from received traffic or not."
        supports: "Switch. Learning is a per-port flag (default on)"
      - quote: "If learning if off, the bridge will end up flooding any traffic for which it has no FDB entry. By default this flag is on."
        supports: "Learning is a per-port flag (default on)"
---

## Core ideas

- IP routing picks a next-hop IP; the link layer needs a hardware address. ARP is the lookup between them, and it only works inside one broadcast domain [@rfc826].
- ARP is a broadcast request ("who has this IP?") and a unicast reply, cached in a table [@rfc826].
- The protocol does not specify cache aging; it is left to implementations [@rfc826].
- A switch (Linux bridge as the documented example) learns source MACs per port and floods frames with unknown destinations [@linux-bridge].
- (Inference, unsourced) Many "can't reach host on the same subnet" faults are an unresolved or wrong ARP entry, not routing.

## Key mechanisms

- **Resolution.** On a cache miss the RFC says the module probably throws the pending packet away, and a REQUEST is broadcast with sender addresses filled and ar$tha not set to anything in particular. The target swaps fields and replies unicast to the requester [@rfc826]. Real stacks queue the packet rather than drop it; that is implementation behaviour, not in the RFC text I read.
- **Opportunistic learning.** A receiver updates an existing entry from any ARP sender fields, and adds a new entry only if it is the target [@rfc826].
- **Gratuitous/announcement.** A request with sender and target IP both set to the announced address refreshes neighbours' caches [@rfc5227].
- **Probe.** A request with sender IP all-zero asks whether an address is in use before claiming it [@rfc5227].
- **Conflict.** An ARP packet whose sender IP is mine but whose sender MAC differs means a duplicate address [@rfc5227].
- **Switch.** Learning is a per-port flag (default on); `flood` controls forwarding of unknown unicast (default on); dynamic entries age out after inactivity [@linux-bridge].

## Facts worth remembering

| Fact | Value |
|---|---|
| ARP hardware type for Ethernet | 1 [@rfc826] |
| ARP opcodes | REQUEST = 1, REPLY = 2 [@rfc826] |
| ACD probes | 3 probes, 1 to 2 s apart, first after 0 to 1 s [@rfc5227] |
| ACD announcements | 2, 2 s apart [@rfc5227] |
| Linux neighbour states | permanent, noarp, reachable, stale, incomplete, delay, probe, failed [@ip-neighbour] |
| Linux defaults (arp(7)) | base_reachable_time_ms 30000, retrans_time_ms 1000, mcast_solicit 3, gc_stale_time 60 s [@linux-arp7] |

## Common misconceptions

- **"ARP crosses routers."** The request is broadcast on the local segment; you ARP for the gateway, never for a remote host [@rfc826].
- **"ARP replies are only for requests I sent."** Receivers merge sender data from any ARP packet they see [@rfc826].
- **"Gratuitous ARP is a reply."** RFC 5227 announcements are requests, for compatibility reasons [@rfc5227].

## Practical implications

- Check the neighbour table first: `ip neigh show`; `FAILED`/`INCOMPLETE` means no ARP answer [@ip-neighbour].
- After moving an IP between hosts, stale caches break traffic until aging or an announcement.
- `ip neigh flush dev eth0` clears dynamic entries; with no arguments it does nothing [@ip-neighbour].
- Cloud virtual networks: whether L2 behaviour such as broadcast or gratuitous ARP is honoured is provider-specific; check your provider's documentation.

## Terminology

| Term | Meaning |
|---|---|
| Broadcast domain | The set of hosts that receive a link-layer broadcast |
| Neighbour table | Kernel cache of IP to MAC mappings (ARP cache) |
| FDB | Switch/bridge forwarding database of MAC to port |
| ACD | IPv4 Address Conflict Detection [@rfc5227] |
