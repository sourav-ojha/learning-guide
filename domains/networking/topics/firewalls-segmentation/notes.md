---
domain: networking
topic: firewalls-segmentation
type: notes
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
      - quote: "the entry is removed from the state table after a preconfigured timeout value is reached"
        supports: "UDP state entries expire on a timer because the firewall cannot tell a session ended"
      - quote: "it often includes NAT information in its state table"
        supports: "NAT state is often stored in the same table"
      - quote: "Traditional packet filtering does not see the identities of the users who are communicating"
        supports: "Packet filtering cannot see user identity"
      - quote: "The inner firewall would block access to the database server by anyone outside the accounting network"
        supports: "Inner boundary example: fencing a database from everyone outside one department"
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
      - quote: "configure TCP keep alives to be sent at intervals of less than 5 minutes"
        supports: "Keepalive guidance for long-lived connections (Nitro v6 350 s default established timeout)"
---

## Core ideas

- Stateless filters judge packets alone; stateful filters track connections. [@nist80041]
- State is finite and expires on timers. [@nist80041] [@nf-conntrack]
- Default deny, inbound and outbound. [@nist80041]
- Segment to limit blast radius. [@nist80041]
- Address-based filters do not know identity. [@nist80041]

## Key mechanisms

- Filter fields: addresses, protocol, ports, interface, direction. [@nist80041]
- State table entry: addresses, ports, connection state. [@nist80041]
- UDP: no session end, so timeout removal. [@nist80041]
- NAT info often lives in the state table. [@nist80041]

## Facts worth remembering

| Fact | Source |
|---|---|
| nf_conntrack_max defaults to bucket count; two entries per connection | [@nf-conntrack] |
| nf_conntrack_tcp_timeout_established default 432000 s | [@nf-conntrack] |
| Kernel doc silent on behaviour at table full | [@nf-conntrack] |
| EC2 SGs cap tracked connections per instance | [@sg-conntrack] |

## Common misconceptions

- "NAT is a firewall." NIST calls NAT a routing technology. [@nist80041]
- "Firewalls inspect everything." Not encrypted or unknown tunneled traffic. [@nist80041]
- "Segmentation equals access control by user." It is location-based. [@nist80041]

## Practical implications

- Set app keepalives below the state timeout. [@sg-conntrack]
- Avoid asymmetric routing through stateful devices (derivation).
- Restrict egress per tier; log denies.

## Terminology

- **Stateful inspection**: filtering with a per-connection state table. [@nist80041]
- **Ingress/egress filtering**: filtering inbound/outbound traffic. [@nist80041]
- **DMZ**: firewall interface with distinct policy for exposed hosts. [@nist80041]
- **Segmentation**: splitting a network into zones with firewalls between.
