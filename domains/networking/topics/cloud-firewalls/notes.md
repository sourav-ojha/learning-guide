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
    anchors:
      - quote: "Security groups are stateful"
        supports: "Security groups are stateful: responses are allowed regardless of rules in the other direction"
      - quote: "Security groups do not filter traffic destined to and from the following"
        supports: "DNS, DHCP, metadata, Time Sync and router traffic is not filtered by security groups"
  - id: sg-rules
    title: "Security group rules"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/security-group-rules.html
    org: AWS
    accessed: 2026-12-02
    section: "Security group rule basics; Security group referencing"
    kind: official-docs
    anchors:
      - quote: "You can specify allow rules, but not deny rules"
        supports: "Security groups are allow-only"
      - quote: "it has an outbound rule that allows all outbound"
        supports: "New security groups start with an allow-all outbound rule"
  - id: nacl
    title: "Control subnet traffic with network access control lists"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/vpc-network-acls.html
    org: AWS
    accessed: 2026-12-02
    section: "Network ACL basics"
    kind: official-docs
    anchors:
      - quote: "Each rule has a number from 1 to 32766"
        supports: "NACL rule numbers range 1 to 32766"
      - quote: "a subnet can be associated with only one network ACL"
        supports: "A subnet has exactly one NACL"
  - id: nacl-custom
    title: "Custom network ACLs for your VPC"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/custom-network-acl.html
    org: AWS
    accessed: 2026-12-02
    section: "Ephemeral ports"
    kind: official-docs
    anchors:
      - quote: "Many Linux kernels (including the Amazon Linux kernel) use ports 32768-61000"
        supports: "Linux ephemeral port range 32768-61000"
      - quote: "Requests originating from Elastic Load Balancing use ports 1024-65535"
        supports: "ELB ephemeral ports 1024-65535"
  - id: nacl-default
    title: "Default network ACL for a VPC"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/default-network-acl.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "A default network ACL is configured to allow all traffic to flow in and out of the subnets with which it is associated."
        supports: "Default NACL allows all traffic in and out"
      - quote: "100 All IPv4 traffic All All 0.0.0.0/0 ALLOW"
        supports: "Default NACL allows all IPv4 traffic via rule 100"
  - id: sg-conntrack
    title: "Amazon EC2 security group connection tracking"
    url: https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/security-group-connection-tracking.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "Max: 432000 seconds Default: 350 seconds for Nitro v6"
        supports: "Idle TCP tracking timeout: max 432000 s, default 350 s on Nitro v6"
      - quote: "432000 seconds for all other instance types"
        supports: "Idle TCP tracking default is 432000 s on instance types other than Nitro v6"
      - quote: "within 600 seconds, the security group for your instance accepts it"
        supports: "Other protocols: reverse traffic within 600 s is accepted as a response"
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
