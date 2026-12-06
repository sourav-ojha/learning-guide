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
    anchors:
      - quote: "The client SHOULD perform a final check on the parameters (e.g., ARP for allocated network address)"
        supports: "Client SHOULD (not MUST) do the final duplicate-address check, e.g. ARP"
      - quote: "the client MUST send a DHCPDECLINE message to the server and restarts the configuration process"
        supports: "Client MUST send DECLINE and restart if the allocated address is in use"
      - quote: "T1 defaults to (0.5 * duration_of_lease). T2 defaults to (0.875 * duration_of_lease)."
        supports: "T1 defaults to 0.5 and T2 to 0.875 of the lease"
      - quote: "it MUST NOT continue using the previous network address and SHOULD notify the local users of the problem"
        supports: "After expiry, if given a new address the client MUST NOT keep using the old one"
      - quote: "Note that the correct operation of DHCP does not depend on the transmission of DHCPRELEASE messages."
        supports: "Release is optional; correct DHCP operation does not depend on it"
  - id: rfc2132
    title: "RFC 2132: DHCP Options and BOOTP Vendor Extensions"
    url: https://www.rfc-editor.org/rfc/rfc2132
    org: IETF
    author: S. Alexander, R. Droms
    published: 1997-03
    accessed: 2026-12-02
    section: "3.3 Subnet Mask; 3.5 Router Option; 3.8 Domain Name Server Option; 9 DHCP Extensions"
    kind: spec
    anchors:
      - quote: "The code for this option is 53, and its length is 1"
        supports: "DHCP message type is option 53"
      - quote: "The code for the domain name server option is 6"
        supports: "DNS servers are option 6, a DHCP option"
  - id: aws-dhcp-options
    title: "Amazon VPC User Guide: DHCP option sets in Amazon VPC"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/VPC_DHCP_Options.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "An EC2 instance in a dual-stack subnet can only retrieve its IPv6 address from the IPv6 DHCP server."
        supports: "Dual-stack subnet instance gets only its IPv6 address, not DNS settings, from the IPv6 DHCP server"
      - quote: "It cannot retrieve any additional network configurations from the IPv6 DHCP server, such as DNS server names or domain names."
        supports: "Dual-stack subnet instance cannot get DNS server names or domain names from the IPv6 DHCP server"
      - quote: "An EC2 instance in a IPv6-only subnet can retrieve its IPv6 address from the IPv6 DHCP server and can retrieve additional networking configuration information"
        supports: "IPv6-only subnet instance can also retrieve DNS server names and domain names from the IPv6 DHCP server"
  - id: aws-dhcp-concepts
    title: "Amazon VPC User Guide: DHCP option set concepts"
    url: https://docs.aws.amazon.com/vpc/latest/userguide/DHCPOptionSetConcepts.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "The default lease time is 140 seconds. Lease renewal typically occurs when half of the lease time has elapsed."
        supports: "VPC IPv6 default lease 140 s; renewal typically at half the lease"
      - quote: "IPv6 Preferred Lease Time : How frequently a running instance with an IPv6 assigned to it goes through DHCPv6 lease renewal. The default lease time is 140 seconds."
        supports: "The 140 s default is the IPv6 preferred lease time"
      - quote: "Acceptable values are between 140 and 4294967295 seconds"
        supports: "Custom option set IPv6 preferred lease time range is 140 to 4294967295 s"
      - quote: "For EC2 instances built on the Nitro System , AWS configures 169.254.169.253 as the default domain name server."
        supports: "Nitro instances get 169.254.169.253 as DNS when the VPC has no option set"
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
- In an AWS VPC the DHCP servers are Amazon's; you specify the network settings they provide by using DHCP option sets [@aws-dhcp-options].
- Instance identity and configuration beyond the network come from instance metadata, not DHCP [@aws-imds].

## Key mechanisms

- **DORA.** DISCOVER (broadcast) then OFFER, then REQUEST (broadcast, naming the chosen server so other servers see their offers declined), then ACK [@rfc2131].
- **Duplicate check.** The client SHOULD perform a final check on the allocated address, for example with ARP; if it detects the address is already in use it MUST send DECLINE and restart configuration [@rfc2131]. See [Ethernet and ARP](topic:ethernet-arp).
- **Renewal.** T1 defaults to 0.5 of the lease: RENEWING, unicast REQUEST to the leasing server. T2 defaults to 0.875: REBINDING, broadcast REQUEST. If the lease expires first, the client moves to INIT and MUST stop other network processing; if it is then given a new address it MUST NOT continue using the previous one [@rfc2131].
- **Release.** A client that no longer needs its address sends DHCPRELEASE; the RFC notes that correct operation of DHCP does not depend on it being sent [@rfc2131].
- **Relays.** A relay agent forwards client broadcasts to servers on other subnets; a non-zero `giaddr` tells the server where to reply [@rfc2131].

## Facts worth remembering

| Fact | Value |
|---|---|
| Message type option | 53; 1 DISCOVER, 2 OFFER, 3 REQUEST, 4 DECLINE, 5 ACK, 6 NAK, 7 RELEASE, 8 INFORM [@rfc2132] |
| Option codes | 1 subnet mask, 3 router, 6 DNS servers, 15 domain name, 50 requested IP, 51 lease time, 58 T1, 59 T2 [@rfc2132] |
| Infinite lease | 0xffffffff [@rfc2131] |
| VPC default DNS | A default option set gives `AmazonProvidedDNS` [@aws-dhcp-concepts] |
| VPC IPv6 lease | Default IPv6 preferred lease time 140 s (custom option set: 140 to 4294967295 s); renewal typically at half the lease time [@aws-dhcp-concepts] |
| VPC option set | One per VPC; one set may serve several VPCs [@aws-dhcp-concepts] |

## Common misconceptions

- **"DHCP gives only an IP."** It also carries mask, router, DNS and more [@rfc2132].
- **"The lease expires and the host drops off at once."** By default renewal starts at T1, 0.5 of the lease [@rfc2131].
- **"DHCP sets the cloud instance's identity."** The instance ID, and tags if you enable access to them, come from instance metadata [@aws-imds].
- **"Editing resolv.conf is enough."** It is read by the resolver [@resolv-conf], but on hosts where a network manager writes it, DHCP renewal may overwrite it (inference; the man page does not say this). Which tool owns it depends on the distribution; check which service manages it on your hosts.

## Practical implications

- A `169.254.x.x` address on a host means no DHCP answer (inference: the link-local fallback; see [IP addressing](topic:ip-addressing)).
- DNS problems on instances often start in the VPC option set (inference from the option set controlling DNS servers) [@aws-dhcp-options].
- If a VPC has no DHCP option set configured, AWS configures `169.254.169.253` as the default domain name server for Nitro instances; for Xen instances no domain name servers are configured [@aws-dhcp-concepts].
- An instance in a dual-stack subnet can only retrieve its IPv6 address from the IPv6 DHCP server, not DNS server or domain names; in an IPv6-only subnet it can also retrieve those [@aws-dhcp-options].
- Containers: not covered here; see [container networking](topic:container-networking).

## Terminology

| Term | Meaning |
|---|---|
| Lease | Time-limited right to use an address [@rfc2131] |
| Relay agent | Forwards DHCP between subnets [@rfc2131] |
| Option set | VPC-level group of DHCP settings [@aws-dhcp-concepts] |
