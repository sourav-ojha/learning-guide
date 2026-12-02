---
domain: networking
topic: cloud-firewalls
type: notes
title: Security groups and network ACLs
updated: 2026-12-02
references:
  - id: sg
    title: "Control traffic to your AWS resources using security groups"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/vpc-security-groups.html
    org: AWS
    accessed: 2026-12-02
    section: "Security group basics"
    kind: official-docs
  - id: sg-rules
    title: "Security group rules"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/security-group-rules.html
    org: AWS
    accessed: 2026-12-02
    section: "Security group rule basics; Security group referencing"
    kind: official-docs
  - id: nacl
    title: "Control subnet traffic with network access control lists"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/vpc-network-acls.html
    org: AWS
    accessed: 2026-12-02
    section: "Network ACL basics"
    kind: official-docs
  - id: nacl-custom
    title: "Custom network ACLs for your VPC"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/custom-network-acl.html
    org: AWS
    accessed: 2026-12-02
    section: "Ephemeral ports"
    kind: official-docs
  - id: nacl-default
    title: "Default network ACL for a VPC"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/default-network-acl.html
    org: AWS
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

- SG: stateful, allow-only, per network interface. [@sg-rules]
- NACL: stateless, ordered allow/deny, per subnet boundary. [@nacl]
- Both must permit; reference SGs not CIDRs between tiers. [@sg-rules]

## Key mechanisms

- SG rules from multiple groups on one resource are aggregated. [@sg-rules]
- NACL: lowest number first, first match wins, `*` deny last. [@nacl] [@nacl-custom]
- SG connection tracking admits replies; untracked flows when both directions allow all. [@sg-conntrack]

## Facts worth remembering

| Fact | Source |
|---|---|
| New SG: no inbound rules, allow-all outbound | [@sg-rules] |
| NACL rule numbers 1 to 32766 | [@nacl] |
| Default NACL allows all in and out | [@nacl-default] |
| Custom NACL ends in deny `*` | [@nacl-custom] |
| Ephemeral: Linux 32768-61000; Win 2008+ 49152-65535; NAT/ELB 1024-65535 | [@nacl-custom] |
| Idle TCP tracking timeout: 432000 s default, 350 s on Nitro v6 | [@sg-conntrack] |
| Other protocols: reverse traffic within 600 s accepted | [@sg-conntrack] |
| Not filtered: Amazon DNS, DHCP, IMDS, Time Sync, router IPs | [@sg] |

## Common misconceptions

- "SGs have deny rules." Allow-only. [@sg-rules]
- "Revoking a rule ends the connection." Tracked flows continue. [@sg-conntrack]
- "A NACL allow is enough." Replies need their own rule. [@nacl]
- "SGs/NACLs can block DNS or IMDS." They cannot. [@nacl]

## Practical implications

- Build tiers by SG reference; keep NACL default or coarse.
- For NACLs allow reply ephemeral ports (1024-65535 covers all clients). [@nacl-custom]
- Alarm on `conntrack_allowance_exceeded`. [@sg-conntrack]
- Use keepalives below 5 minutes for long-idle connections. [@sg-conntrack]

## Terminology

- **SG**: stateful instance-level filter.
- **NACL**: stateless subnet-level filter.
- **Ephemeral port**: client-chosen source port replies return to.
- **Connection tracking**: per-flow state enabling replies. [@sg-conntrack]
