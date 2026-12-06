---
domain: networking
topic: cloud-firewalls
type: guide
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
      - quote: "Consider creating network ACLs with rules similar to your security groups, to add an additional layer of security to your VPC"
        supports: "AWS suggests considering NACLs as an additional layer"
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
      - quote: "which means that information about previously sent or received traffic is not saved"
        supports: "NACLs are stateless: you must allow return traffic yourself"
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
      - quote: "Requests originating from Elastic Load Balancing use ports 1024-65535."
        supports: "ELB ephemeral ports 1024-65535"
      - quote: "Windows Server 2008 and later versions use ports 49152-65535."
        supports: "Windows Server 2008+ ephemeral ports 49152-65535"
      - quote: "A NAT gateway uses ports 1024-65535"
        supports: "NAT gateway ephemeral ports 1024-65535"
      - quote: "you can open ephemeral ports 1024-65535. However, you can also add rules to the ACL to deny traffic on any malicious ports within that range"
        supports: "opening 1024-65535 for replies and placing specific denies earlier"
      - quote: "your load balancer can't carry out health checks on the instances"
        supports: "Health checks fail after adding a NACL deny: a deny on 0.0.0.0/0 or the subnet CIDR blocks load balancer probes"
  - id: nacl-default
    title: "Default network ACL for a VPC"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/default-network-acl.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "A default network ACL is configured to allow all traffic to flow in and out of the subnets with which it is associated."
        supports: "default NACL allows all traffic in and out"
      - quote: "100 All IPv4 traffic All All 0.0.0.0/0 ALLOW"
        supports: "Default NACL inbound rule 100 allows all IPv4 traffic"
      - quote: "101 All IPv6 traffic All All ::/0 ALLOW"
        supports: "Default NACL inbound rule 101 allows all IPv6 traffic"
  - id: sg-conntrack
    title: "Amazon EC2 security group connection tracking"
    url: https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/security-group-connection-tracking.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "Min: 60 seconds Max: 432000 seconds Default: 350 seconds for Nitro v6"
        supports: "Idle TCP tracking timeout: min 60 s, max 432000 s, default 350 s on Nitro v6"
      - quote: "432000 seconds for all other instance types"
        supports: "default 432000 s on instance types other than Nitro v6"
      - quote: "An untracked flow of traffic is immediately interrupted if the rule that enables the flow is removed or modified"
        supports: "Untracked flows are cut immediately when the admitting rule is removed"
      - quote: "and there is a corresponding rule in the other direction that permits all response traffic (0.0.0.0/0 or ::/0) for any port (0-65535)"
        supports: "If a rule allows all traffic (0.0.0.0/0) in one direction and the opposite direction allows everything on all ports, that flow is not tracked"
      - quote: "The response traffic for an untracked flow is allowed based on the inbound or outbound rule that permits the response traffic, not based on tracking information"
        supports: "For an untracked flow, response traffic is allowed by the rule itself, not by tracking"
      - quote: "The security group continues to allow packets until existing connections time out"
        supports: "Tracking is why a stuck long-lived connection may persist after you revoke access: tracked connections are not interrupted when the rule changes"
      - quote: "configure TCP keep alives to be sent at intervals of less than 5 minutes"
        supports: "Long-lived connections: use keepalives under 5 minutes so they keep their tracked state and are not dropped by the idle timeout on newer instance types"
      - quote: "To ensure that traffic is immediately interrupted, or that all traffic is subject to firewall rules regardless of the tracking state, you can use a network ACL"
        supports: "Custom NACLs give explicit deny and immediate cut-off, regardless of connection tracking"
---

## Why it matters

Two independent filters sit on every VPC path: security groups on the network interface, network ACLs on the subnet boundary. The classic outages are a rule that "should" work but the other filter drops the reply, a rule change that does not kill an existing connection, and a database exposed to a CIDR instead of to the app tier.

## The 80/20

- **Security group (SG): stateful, allow-only, on the ENI.** No deny rules; no inbound rules means no inbound traffic; replies to allowed flows pass regardless of the other direction's rules. [@sg-rules] [@sg]
- **NACL: stateless, ordered, allow and deny, on the subnet.** Lowest rule number that matches wins; the implicit `*` rule denies. You must allow return traffic yourself. [@nacl] [@nacl-custom]
- **A flow passes only if both filters pass in each direction it crosses** (derivation from the above): SG on each endpoint, NACL at each subnet boundary it crosses.
- **Reference security groups, not CIDRs, for internal tiers.** The rule then follows instances as they scale. [@sg-rules]
- **Rule edits do not necessarily cut live connections.** Tracked flows survive; untracked ones do not. [@sg-conntrack]
- Default NACL allows everything, so most VPCs only have SGs doing real work. [@nacl-default]

Defer: prefix lists, managed firewall services, DNS Firewall, cross-VPC SG association.

## How it works

### Security groups

Rules specify protocol, port range, and a source/destination: CIDR, prefix list, or another security group. [@sg-rules] Several SGs on one interface are aggregated into one rule set (union). [@sg-rules] New groups start with no inbound rules and one allow-all outbound rule. [@sg-rules]

Referencing a group as source matches the private IPs of the interfaces in that group; it does not copy that group's rules. [@sg-rules]

```
alb-sg   in: 443 from 0.0.0.0/0
web-sg   in: 8080 from alb-sg
db-sg    in: 5432 from web-sg
```

This is the three-tier pattern from the AWS docs. [@sg-rules] The database is reachable only from web instances, however many exist.

Not filtered by SGs (or NACLs): Amazon DNS, DHCP, instance metadata, Time Sync, and the default VPC router addresses. [@sg] [@nacl]

### Connection tracking

SGs track connections so responses are allowed. If a rule allows all traffic (0.0.0.0/0) in one direction and the opposite direction allows everything on all ports, that flow is not tracked, and response traffic is allowed by the rule itself. [@sg-conntrack] Consequences, from the docs:

- A tracked flow survives removal of the rule that admitted it until it times out; an untracked flow is cut immediately. [@sg-conntrack]
- Connections through NAT gateways, NLBs, PrivateLink endpoints and several others are always tracked. [@sg-conntrack]
- Each instance has a maximum number of tracked connections; beyond it packets drop. Metrics `conntrack_allowance_exceeded` and `conntrack_allowance_available` expose this. [@sg-conntrack]
- Idle TCP established timeout is configurable (60 to 432000 s); default 350 s on Nitro v6 instance types and 432000 s on all other instance types. [@sg-conntrack]

Tracking is why a "stuck" long-lived connection may persist after you revoke access, and why long-idle connections can break on newer instance types: use keepalives under 5 minutes. [@sg-conntrack]

### Network ACLs

Rules numbered 1 to 32766, evaluated lowest first, first match wins, evaluated as traffic enters and leaves the subnet, not within it. [@nacl] Each NACL ends with an undeletable `*` deny. [@nacl-custom] The default NACL allows all traffic in and out (rule 100 for IPv4, rule 101 for IPv6). [@nacl-default] A subnet has exactly one NACL. [@nacl]

Because NACLs are stateless, every inbound allow needs a matching outbound rule for the reply, on the client's ephemeral port range. The client picks it: many Linux 32768-61000, Windows Server 2008+ 49152-65535, ELB and NAT gateway 1024-65535. [@nacl-custom] Practical rule: allow 1024-65535 for replies and put specific denies earlier. [@nacl-custom]

## Practical examples

Worked decision (derivation): client 203.0.113.10 hits web instance on 443 in a custom-NACL subnet.

| Step | Check | Needed |
|---|---|---|
| 1 | NACL inbound, subnet | allow TCP 443 from client |
| 2 | web-sg inbound | allow 443 from client or ALB sg |
| 3 | reply: SG | automatic (stateful) |
| 4 | reply: NACL outbound | allow TCP to client's ephemeral port |

Omit step 4 and the SYN-ACK is dropped; the client sees timeout, the server's logs show nothing useful. Illustrative command shape to list rules: `aws ec2 describe-security-group-rules --filters Name=group-id,Values=<sg>`.

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Connect timeout, SG looks right | NACL missing allow or return-port rule | NACL both directions; Reachability Analyzer |
| Revoked rule, session still alive | flow was tracked | expected until timeout [@sg-conntrack] |
| Sporadic drops on busy instance | conntrack allowance exceeded | the metric above [@sg-conntrack] |
| Idle DB/pool connections die | tracking idle timeout | compare timeout to idle gaps [@sg-conntrack] |
| Health checks fail after adding NACL deny | deny on 0.0.0.0/0 or subnet CIDR blocks LB probes | NACL denies [@nacl-custom] |
| Cannot block DNS/IMDS with SG or NACL | these paths are not filtered | use DNS Firewall, IMDS options [@nacl] |

## Trade-offs

- **SG reference vs CIDR:** references track scaling but cannot be used when traffic goes via a middlebox; there use IPs or subnet CIDRs. [@sg-rules]
- **NACLs on or off:** default allow-all is simple; custom NACLs give explicit deny and immediate cut-off at the cost of ephemeral-port rule maintenance. [@sg-conntrack] AWS suggests considering NACLs as an additional layer. [@sg]
- **Allow-all outbound:** convenient (the default) but removes egress control; restricting it needs knowing every destination.
- **One SG per function:** fewer groups reduce mistakes. [@sg]

## Troubleshooting

1. Establish direction and the two endpoints' subnets and SGs.
2. Reachability Analyzer for the path; it names SG, NACL or route blockers.
3. If only some connections fail: tracking and conntrack metrics.
4. If new connections fail, old work: NACL change or rule number order.
5. Flow logs ([VPC fundamentals](topic:vpc-fundamentals)) show ACCEPT or REJECT per interface to localize which side.

## Related topics

- [VPC fundamentals](topic:vpc-fundamentals): routes decide the path these filters apply to.
- [Firewalls and segmentation](topic:firewalls-segmentation): the general model behind stateful filtering.
- [Zero trust](topic:zero-trust): identity-based access beyond network location. Defer until the above is solid.
