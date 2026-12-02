---
domain: networking
topic: zero-trust
type: notes
title: Zero trust networking
updated: 2026-12-02
references:
  - id: nist800207
    title: "NIST SP 800-207: Zero Trust Architecture"
    url: https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-207.pdf
    org: NIST
    author: S. Rose, O. Borchert, S. Mitchell, S. Connelly
    published: 2020-08
    accessed: 2026-12-02
    section: "2.1 Tenets of Zero Trust; 3.2 Deployed Variations of the Abstract Architecture; 7.3 Steps to Introducing ZTA to a Perimeter-Based Architected Network"
    kind: spec
---

## Core ideas

- Network location alone does not imply trust; requests from inside a legacy perimeter must meet the same requirements as any other [@nist800207].
- Access is decided per session, per resource, by dynamic policy over identity, device state and context [@nist800207].
- No asset is inherently trusted; its security posture is evaluated for each request [@nist800207].
- Authorisation to one resource does not grant access to another [@nist800207].

## Key mechanisms

- **Decision and enforcement.** A policy engine evaluates, a policy administrator sets up the channel, a policy enforcement point sits on the path [@nist800207]. These are logical components; one system may play several roles, and some products merge engine and administrator [@nist800207].
- **Agent/gateway model.** A device agent sends traffic to the enforcement point; a gateway directly in front of the resource lets only approved paths through [@nist800207].
- **Inputs.** Client identity (user or service), requesting-asset state (software versions, network location, time, observed behaviour) and environmental attributes [@nist800207].
- **Continuous checks.** Reauthentication and reauthorisation can be triggered by time, a new resource request, resource modification or anomalous activity [@nist800207].

## Facts worth remembering

| Fact | Value |
|---|---|
| Tenet 2 | All communication secured regardless of network location [@nist800207] |
| Tenet 3 | Per-session access, least privilege [@nist800207] |
| Tenet 6 | Authentication and authorisation dynamic and strictly enforced before access [@nist800207] |
| Migration start | Survey assets, subjects, data flows and workflows first [@nist800207] |

## Common misconceptions

- **"Zero trust means no firewalls."** The standard says most definitions still relate to perimeters, such as micro-perimeters [@nist800207].
- **"It is a product."** It is an architecture built from tenets, and not every tenet is expected in purest form [@nist800207].
- **"Authenticate once at the VPN."** Trust is evaluated before each access and per resource [@nist800207].

## Practical implications

- Inventory first: incomplete knowledge makes the policy engine deny legitimate requests, especially with shadow IT [@nist800207].
- Make service identity real (see [mTLS](topic:mtls)); network position is a weak identity.
- Treat privileged accounts with extra scrutiny when assigning attributes [@nist800207].

## Terminology

| Term | Meaning |
|---|---|
| PE / PA / PEP | Policy engine decides, administrator configures the path, enforcement point enforces [@nist800207] |
| ZTA | Zero trust architecture |
| Least privilege | Only the access needed for the task [@nist800207] |
| Shadow IT | Unknown deployments that break inventory-based policy [@nist800207] |
