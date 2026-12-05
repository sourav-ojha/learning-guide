---
domain: networking
topic: firewalls-segmentation
type: guide
title: Firewalls and network segmentation
updated: 2026-12-02
references:
  - id: nist80041
    title: "NIST SP 800-41 Rev. 1: Guidelines on Firewalls and Firewall Policy"
    url: https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-41r1.pdf
    org: NIST
    author: K. Scarfone, P. Hoffman
    published: 2009-09
    accessed: 2026-12-02
    section: "Executive Summary; 2.1.1 Packet Filtering; 2.1.2 Stateful Inspection; 2.3; 3.3; 4.3"
    kind: spec
    anchors:
      - quote: "all inbound and outbound traffic not expressly permitted by the firewall policy should be blocked"
        supports: "Default deny: traffic not expressly permitted by policy should be blocked, inbound and outbound"
      - quote: "they cannot associate multiple requests within a single session to each other"
        supports: "Stateless packet filters cannot associate packets of one session"
      - quote: "the most common example of a pure packet filtering device is a network router that employs access control lists"
        supports: "A router with ACLs is the typical pure packet filter"
      - quote: "the entry is removed from the state table after a preconfigured timeout value is reached"
        supports: "UDP state entries expire on a timer because the firewall cannot tell a session ended"
      - quote: "it is common for firewalls to check attributes such as TCP sequence numbers and reject packets that are out of sequence"
        supports: "Stateful firewalls may reject out-of-sequence TCP packets"
      - quote: "it often includes NAT information in its state table"
        supports: "NAT state is often stored in the same table"
      - quote: "Traditional packet filtering does not see the identities of the users who are communicating"
        supports: "Packet filtering cannot see user identity"
      - quote: "The inner firewall would block access to the database server by anyone outside the accounting network"
        supports: "Inner boundary example: fencing a database from everyone outside one department"
      - quote: "Outbound traffic with invalid source addresses should be blocked"
        supports: "Egress: only legitimate source addresses leave"
      - quote: "layers of firewalls is quite common to provide defense-in-depth"
        supports: "Multiple firewall layers give defence in depth"
  - id: nf-conntrack
    title: "Netfilter Conntrack Sysfs variables"
    url: https://www.kernel.org/doc/html/latest/networking/nf_conntrack-sysctl.html
    org: Linux kernel
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "This value is set to nf_conntrack_buckets by default"
        supports: "nf_conntrack_max defaults to the bucket count"
      - quote: "connection tracking entries are added to the table twice"
        supports: "each connection is stored twice, once per direction"
      - quote: "Number of currently allocated flow entries"
        supports: "nf_conntrack_count is current use"
      - quote: "default 432000 (5 days)"
        supports: "nf_conntrack_tcp_timeout_established default is 432000 s"
  - id: sg-conntrack
    title: "Amazon EC2 security group connection tracking"
    url: https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/security-group-connection-tracking.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "any packets that are sent or received are dropped because a new connection cannot be established"
        supports: "EC2 drops packets once the per-instance tracked-connection maximum is reached"
      - quote: "Amazon EC2 defines the maximum number of connections that can be tracked per instance"
        supports: "EC2 SGs cap tracked connections per instance"
      - quote: "then that flow of traffic is not tracked"
        supports: "Flows are untracked when both directions allow all traffic"
      - quote: "configure TCP keep alives to be sent at intervals of less than 5 minutes"
        supports: "Keepalive guidance for long-lived connections (Nitro v6 350 s default established timeout)"
      - quote: "Asymmetric routing, where traffic comes into an instance through one network interface and leaves through a different network interface"
        supports: "Asymmetric routing is a tracking concern on EC2 (performance, per AWS)"
---

## Why it matters

Firewalls explain three production surprises: connections that die after idling, a "full" state table that drops new flows, and an attacker who lands on one host and reaches everything else. Segmentation is the design answer to the last one.

## The 80/20

- **A stateless filter judges each packet alone; a stateful one keeps a table of connections** and lets replies and in-state packets through. [@nist80041]
- **State is memory with a timeout.** For UDP the firewall cannot know a session ended, so entries expire on a timer. [@nist80041]
- **Default deny:** NIST's guidance is that traffic not expressly permitted by policy should be blocked, inbound and outbound. [@nist80041]
- **Filter egress, not only ingress.** Outbound rules limit what a compromised host can reach. [@nist80041]
- **Segment by risk and trust** so one breach does not equal full access. [@nist80041]
- **Network location is not identity.** Packet filters cannot see users; identity-based policy needs another layer. [@nist80041]

Defer: application-proxy gateways, WAFs, IPS, protocol analysis.

## How it works

### Stateless packet filtering

A ruleset over source and destination address, protocol, ports and interface/direction. [@nist80041] A router with ACLs is the typical pure example. [@nist80041] It cannot associate packets of one session, so a reply must be allowed by its own rule (this is why [NACLs](topic:cloud-firewalls) need ephemeral-port rules).

### Stateful inspection

The firewall checks a new connection against the ruleset; if permitted it stores an entry (addresses, ports, state) and passes later matching packets. [@nist80041]

```
src             sport  dst           dport  state
192.168.1.100   1030   192.0.2.71    80     Initiated
192.168.1.102   1031   10.12.18.74   80     Established
```

(NIST's example table shape.) [@nist80041] For TCP the firewall follows establishment, usage and termination, and may reject out-of-sequence packets; this is where [TCP](topic:tcp) state matters. [@nist80041] For UDP it tracks addresses and ports only, so a DNS response passes only if the query was seen, and entries die on timeout. [@nist80041] NAT state is often stored in the same table. [@nist80041]

### What state costs

Memory and lookup per flow, plus a limit. In Linux netfilter the table size is `nf_conntrack_max` (defaulting to the bucket count), current use is `nf_conntrack_count`, and each connection is stored twice, once per direction. [@nf-conntrack] The established-TCP timeout defaults to 432000 s (5 days). [@nf-conntrack] The kernel page does not say what happens at the limit; check your kernel logs and the distribution's behaviour rather than assuming.

Cloud analogue: EC2 security groups cap tracked connections per instance, drop packets beyond it, and untracked flows exist when both directions allow all. [@sg-conntrack] Asymmetric routing breaks stateful filtering because the return path never saw the outbound packet (derivation from the table model above).

### Policy design

1. Start from default deny both ways. [@nist80041]
2. Allow by need: protocol, specific addresses, specific ports, ICMP types. [@nist80041]
3. Egress: allow only the destinations a tier needs (package mirrors, DNS, APIs); also only legitimate source addresses leave. [@nist80041]
4. Log denies and review; remove dead rules (practice).

### Segmentation

Place firewalls at logical boundaries; add inner boundaries where internal users or systems have different trust, for example fencing a database from everyone outside one department. [@nist80041] Multiple layers give defence in depth, including host firewalls. [@nist80041] A DMZ is an interface with its own policy for externally exposed hosts. [@nist80041]

In cloud, the same boundaries are VPCs, subnets and security-group references ([cloud firewalls](topic:cloud-firewalls)).

### Network vs identity

Traditional packet filtering does not see user identity; identity policies come from VPN authentication, NAC, or application proxies, and logs should record the identity, not just the IP. [@nist80041] Segmentation limits where an address can reach; it does not tell you who is behind it. ([Zero trust](topic:zero-trust) builds on that gap.)

## Practical examples

Illustrative nftables-style default-deny shape (not captured output):

```
table inet filter {
  chain input { type filter hook input priority 0; policy drop;
    ct state established,related accept
    tcp dport 443 accept }
}
```

The `ct state` line is the stateful part; without it replies need explicit rules.

Inspect state on Linux (commands from conntrack-tools; illustrative): `conntrack -L | wc -l` versus `sysctl net.netfilter.nf_conntrack_max`.

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Idle connections die silently | state entry expired before app keepalive | compare timeout to idle gap [@sg-conntrack] |
| New connections fail under load | tracking table full | count versus max [@nf-conntrack] |
| Asymmetric path drops | return traffic hits a firewall without state | trace both directions |
| Unencrypted rules ignore tunnels | firewall cannot inspect encrypted or tunneled traffic | policy for what it cannot read [@nist80041] |
| Flat network breach spreads | no internal boundaries | reachability matrix |

## Trade-offs

- **Stateful vs stateless:** stateful is easier to write, costs memory and a cap; stateless is cheap and bounded but needs reply rules. [@nist80041]
- **Strict egress:** limits exfiltration; costs operational friction when dependencies change.
- **Many segments:** smaller blast radius; more rules and more debugging paths.
- **Firewalls cannot inspect what they cannot understand** (encryption, unknown tunnels), so policy must decide to permit or block it. [@nist80041]

## Troubleshooting

1. Identify which devices see the flow in each direction.
2. Check deny logs, then the state table for the 5-tuple.
3. Compare idle time with the tracking timeout.
4. Compare table count with its max.
5. Confirm the return path goes through the same stateful device.

## Related topics

- [Security groups and NACLs](topic:cloud-firewalls): stateful and stateless filters in AWS.
- [IP routing](topic:ip-routing), [TCP](topic:tcp): paths and connection states.
- [Zero trust](topic:zero-trust), [Linux network stack](topic:linux-network-stack): defer.
