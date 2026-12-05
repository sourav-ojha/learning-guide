---
domain: networking
topic: dhcp
type: notes
title: DHCP and host network configuration
updated: 2026-12-02
references:
  - id: rfc2131
    title: "RFC 2131: Dynamic Host Configuration Protocol"
    url: https://www.rfc-editor.org/rfc/rfc2131
    org: IETF
    author: R. Droms
    published: 1997-03
    accessed: 2026-12-02
    section: "3.1 Client-server interaction - allocating a network address; 4.4.1 Initialization and allocation of network address; 4.4.5 Reacquisition and expiration; 4.4.6 DHCPRELEASE"
    kind: spec
  - id: rfc2132
    title: "RFC 2132: DHCP Options and BOOTP Vendor Extensions"
    url: https://www.rfc-editor.org/rfc/rfc2132
    org: IETF
    author: S. Alexander, R. Droms
    published: 1997-03
    accessed: 2026-12-02
    section: "3.3 Subnet Mask; 3.5 Router Option; 3.8 Domain Name Server Option; 9 DHCP Extensions"
    kind: spec
  - id: aws-dhcp-options
    title: "Amazon VPC User Guide: DHCP option sets in Amazon VPC"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/VPC_DHCP_Options.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
  - id: aws-dhcp-concepts
    title: "Amazon VPC User Guide: DHCP option set concepts"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/DHCPOptionSetConcepts.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
  - id: aws-imds
    title: "Amazon EC2 User Guide: Use instance metadata to manage your EC2 instance"
    url: https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-instance-metadata.html
    org: AWS
    accessed: 2026-12-02
    section: "Instance metadata categories"
    kind: official-docs
  - id: resolv-conf
    title: "resolv.conf(5) - Linux manual page"
    url: https://man7.org/linux/man-pages/man5/resolv.conf.5.html
    org: Linux man-pages
    accessed: 2026-12-02
    kind: official-docs
---

## Core ideas

- DHCP is a four-message broadcast exchange that gives a client an address plus parameters, for a limited time (a lease) [@rfc2131].
- The lease is a promise that must be renewed; the client does this by itself, first unicast to the same server, then broadcast [@rfc2131].
- Gateway and DNS servers are DHCP options, not part of the address grant [@rfc2132].
- In a cloud VPC the DHCP server is the platform's; you influence it only through option sets [@aws-dhcp-options].
- Instance identity and configuration beyond the network come from instance metadata, not DHCP [@aws-imds].

## Key mechanisms

- **DORA.** DISCOVER (broadcast) then OFFER, then REQUEST (broadcast, naming the chosen server so other servers see their offers declined), then ACK [@rfc2131].
- **Duplicate check.** The client SHOULD probe the newly received (allocated) address, for example with ARP, and send DECLINE if it is in use [@rfc2131]. See [Ethernet and ARP](topic:ethernet-arp).
- **Renewal.** T1 defaults to 0.5 of the lease: RENEWING, unicast REQUEST to the leasing server. T2 defaults to 0.875: REBINDING, broadcast REQUEST. At expiry the client returns to INIT and must stop using the address if it gets a different one [@rfc2131].
- **Release.** Optional; correctness does not depend on it being sent [@rfc2131].
- **Relays.** A relay agent forwards client broadcasts to servers on other subnets; a non-zero `giaddr` tells the server where to reply [@rfc2131].

## Facts worth remembering

| Fact | Value |
|---|---|
| Message type option | 53; 1 DISCOVER, 2 OFFER, 3 REQUEST, 4 DECLINE, 5 ACK, 6 NAK, 7 RELEASE, 8 INFORM [@rfc2132] |
| Option codes | 1 subnet mask, 3 router, 6 DNS servers, 15 domain name, 50 requested IP, 51 lease time, 58 T1, 59 T2 [@rfc2132] |
| Infinite lease | 0xffffffff [@rfc2131] |
| VPC default DNS | A default option set gives `AmazonProvidedDNS` [@aws-dhcp-concepts] |
| VPC IPv6 lease | Default 140 s; renewal around half the lease [@aws-dhcp-concepts] |
| VPC option set | One per VPC; one set may serve several VPCs [@aws-dhcp-concepts] |

## Common misconceptions

- **"DHCP gives only an IP."** It also carries mask, router, DNS and more [@rfc2132].
- **"The lease expires and the host drops off at once."** Renewal starts at about half the lease [@rfc2131].
- **"DHCP sets the cloud instance's identity."** Instance ID, tags and similar come from metadata [@aws-imds].
- **"Editing resolv.conf is enough."** It is read by the resolver [@resolv-conf], but on hosts where a network manager writes it, DHCP renewal may overwrite it. Which tool owns it depends on the distribution; check which service manages it on your hosts.

## Practical implications

- A `169.254.x.x` address on a host means no DHCP answer ([IP addressing](topic:ip-addressing)).
- DNS problems on instances usually start in the VPC option set [@aws-dhcp-options].
- With no option set on Nitro instances AWS configures `169.254.169.253` as DNS; on Xen instances no DNS is configured [@aws-dhcp-concepts].
- A dual-stack instance gets its IPv6 address from DHCPv6 but no extra settings from it; IPv6-only subnets also get DNS names [@aws-dhcp-options].
- Containers: not covered here; see [container networking](topic:container-networking).

## Terminology

| Term | Meaning |
|---|---|
| Lease | Time-limited right to use an address [@rfc2131] |
| Relay agent | Forwards DHCP between subnets [@rfc2131] |
| Option set | VPC-level group of DHCP settings [@aws-dhcp-concepts] |
