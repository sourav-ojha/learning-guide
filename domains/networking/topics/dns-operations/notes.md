---
domain: networking
topic: dns-operations
type: notes
title: Operating DNS
updated: 2026-12-02
references:
  - id: rfc2182
    title: "RFC 2182: Selection and Operation of Secondary DNS Servers"
    url: https://www.rfc-editor.org/rfc/rfc2182
    org: IETF
    accessed: 2026-12-02
    section: "3 Secondary servers; 5 How many secondaries?; 7 Serial number maintenance"
    kind: spec
    anchors:
      - quote: "It is recommended that three servers be provided for most organisation level zones, with at least one which must be well removed from the others"
        supports: "Three authoritative servers recommended for most organisation zones, at least one well removed from the others"
      - quote: "are not included in the count of servers"
        supports: "Stealth servers (authoritative but not listed in NS records) do not count toward the number of servers"
      - quote: "Never simply decrease the serial number."
        supports: "Serial number must not simply be decreased"
      - quote: "The serial number must be incremented every time a change, or group of changes, is made to the zone on the primary server."
        supports: "Serial number must be incremented on every change"
      - quote: "increment the serial number, several times, until it has reached the value desired. At each step, wait until all secondary servers have updated"
        supports: "to make a serial smaller, increment it stepwise and wait for all secondaries at each step"
  - id: rfc9364
    title: "RFC 9364: DNS Security Extensions (DNSSEC)"
    url: https://www.rfc-editor.org/rfc/rfc9364
    org: IETF
    accessed: 2026-12-02
    section: "Abstract; 1 Introduction"
    kind: spec
    anchors:
      - quote: "describes a set of protocols that provide origin authentication of DNS data"
        supports: "DNSSEC provides origin authentication of DNS data"
  - id: rfc6781
    title: "RFC 6781: DNSSEC Operational Practices, Version 2"
    url: https://www.rfc-editor.org/rfc/rfc6781
    org: IETF
    accessed: 2026-12-02
    section: "2 Keeping the Chain of Trust Intact; 3.3 Key Effectivity Period; 4.1 Key Rollovers"
    kind: spec
    anchors:
      - quote: "broken chains of trust will result in data being marked as Bogus"
        supports: "A broken chain of trust makes data Bogus"
      - quote: "a reasonable key effectivity period for KSKs that have a parent zone is one year"
        supports: "KSK about a year when regularly rolled"
      - quote: "Where keys are stored online and the exposure to various threats of compromise is fairly high, an intended key effectivity period of a month is reasonable for Zone Signing Keys"
        supports: "Online ZSK about a month where exposure is fairly high"
  - id: r53-routing
    title: "Amazon Route 53 Developer Guide: Choosing a routing policy"
    url: https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/routing-policy.html
    org: AWS
    accessed: 2026-12-02
    kind: official-docs
    anchors:
      - quote: "respond to DNS queries with up to eight healthy records selected at random"
        supports: "Multivalue answer returns up to eight healthy records chosen at random"
---

## Core ideas

- DNS is a dependency of everything; availability of the authoritative servers is availability of the name.
- Redundancy means independent failure domains, not just more servers [@rfc2182].
- Traffic-steering records (weighted, latency, failover) are answer selection at the authoritative server, constrained by resolver caching.
- DNSSEC adds origin authentication of DNS data [@rfc9364], and a broken chain makes data Bogus and names unreachable to validators [@rfc6781].
- Every change is as slow as the TTL already cached somewhere (derivation).

## Key mechanisms

- **Delegation.** The parent zone's NS records point at the child's servers; secondaries obtain zone data from the primary using DNS mechanisms [@rfc2182].
- **Secondaries.** At least two listed servers, three recommended for most zones, at least one far from the others [@rfc2182].
- **Serial numbers** must be incremented on every change; never simply decrease one. To make a serial smaller, increment it several times, waiting for all secondaries to update at each step [@rfc2182].
- **Routing policies** (Route 53): simple, failover, geolocation, geoproximity, latency, IP-based, multivalue (up to eight healthy records at random), weighted, AZ-affinity [@r53-routing].
- **DNSSEC keys.** ZSK rollover by pre-publish (four stages) or double-signature (three stages, more signatures); KSK rollover also involves the parent DS [@rfc6781].

## Facts worth remembering

| Fact | Value |
|---|---|
| Recommended authoritative servers | 2 minimum, 3 for most organisation zones, 4 or 5 for higher reliability [@rfc2182] |
| Stealth servers | Not in NS records, not counted toward the total [@rfc2182] |
| Reasonable key effectivity periods | KSK one year if rolled regularly; ZSK about a month when stored online with fairly high exposure [@rfc6781] |
| Multivalue answer | Up to 8 healthy records [@r53-routing] |

## Common misconceptions

- **"More NS records on one network is redundancy."** Same-segment servers fail together [@rfc2182].
- **"DNSSEC encrypts DNS."** The sources describe origin authentication; confidentiality is not claimed [@rfc9364].
- **"DNSSEC failure degrades gracefully."** Broken chains make data Bogus and can make whole subdomains unreachable to validating clients [@rfc6781].
- **"Weighted records give exact traffic splits."** Resolvers cache answers, so the split is per lookup, not per request (inference).

## Practical implications

- Spread NS across providers or networks and keep the parent NS set in sync with the zone.
- Lower TTL ahead of a change by at least the old TTL; raise it after.
- Automate signature refresh and DS updates, and monitor expiry.
- Treat DNS changes as deploys: staged, reversible, observed.

## Terminology

| Term | Meaning |
|---|---|
| Secondary | Authoritative server that copies the zone from a primary [@rfc2182] |
| KSK / ZSK | Key-signing and zone-signing keys; KSK is anchored by a DS at the parent [@rfc6781] |
| Bogus | DNSSEC validation state for data that fails validation [@rfc6781] |
| Stealth server | Authoritative server not listed in NS records [@rfc2182] |
