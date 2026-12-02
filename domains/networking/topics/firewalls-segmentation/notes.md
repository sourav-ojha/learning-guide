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
  - id: nf-conntrack
    title: "Netfilter Conntrack Sysfs variables"
    url: https://www.kernel.org/doc/html/latest/networking/nf_conntrack-sysctl.html
    org: Linux kernel
    accessed: 2026-12-02
    kind: official-docs
  - id: sg-conntrack
    title: "Amazon EC2 security group connection tracking"
    url: https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/security-group-connection-tracking.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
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
