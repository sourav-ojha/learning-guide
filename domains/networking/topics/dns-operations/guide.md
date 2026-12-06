---
domain: networking
topic: dns-operations
type: guide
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
      - quote: "increment the serial number, several times, until it has reached the value desired. At each step, wait until all secondary servers have updated"
        supports: "to make a serial smaller, increment it stepwise and wait for all secondaries at each step"
      - quote: "It is recommended that three servers be provided for most organisation level zones, with at least one which must be well removed from the others."
        supports: "Run at least two, preferably three, authoritative servers in separate failure domains"
      - quote: "The DNS specification and domain name registration rules require at least two servers for every zone."
        supports: "Run at least two authoritative servers"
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

## Why it matters

When DNS fails, every service behind the name fails, regardless of how healthy the servers are. Operating it means designing authoritative redundancy, steering traffic through records without surprises, signing zones without locking yourself out, and changing records without outages.

## The 80/20

- Run at least two, preferably three, authoritative servers in separate failure domains [@rfc2182].
- Changes propagate at the speed of cached TTLs; plan around the old TTL, not the new one (derivation).
- Routing policies determine how Route 53 responds to queries [@r53-routing]; they cannot control what a resolver caches (inference).
- DNSSEC authenticates the origin of DNS data [@rfc9364] and its main operational risk is breaking the chain of trust [@rfc6781].
- Keep the parent delegation and the zone's own NS set consistent.

Defer: NSEC/NSEC3 details, algorithm rollovers, anycast design.

## How it works

### Delegation and redundancy

The parent zone delegates with NS records; the child's servers are authoritative. RFC 2182 says to list at least two servers and recommends three for most organisation zones, with at least one far from the others; servers should be dispersed so one link or power failure cannot take them all out, and a single LAN segment is unsuitable [@rfc2182]. Servers not in NS records (stealth) do not count [@rfc2182]. Practice (not in the RFC): using two independent providers also protects against a provider-wide outage.

Zone data flows from a primary to secondaries. The serial number must be incremented on every change; never simply decrease it. To make it smaller, increment through large values and wait for all secondaries to follow at each step [@rfc2182].

### Traffic-steering records

Route 53 offers simple, failover (active-passive), geolocation, geoproximity, latency (best AWS Region), IP-based, multivalue (up to eight healthy records chosen at random), weighted and AZ-affinity policies [@r53-routing]. Limits follow from DNS itself (inference): the authoritative server sees the resolver, not the client, unless the resolver sends EDNS Client Subnet; answers are cached for the TTL; so after a record changes or health checks fail, a resolver that cached the old answer keeps serving it for up to one TTL (plus detection time), and a weighted split is per cache fill. Keep TTLs on steering records short, and remember some clients cache longer than the TTL (commonly reported in practice, not specified by the DNS standards).

### DNSSEC

DNSSEC provides origin authentication of DNS data [@rfc9364]. The chain from parent to child must stay intact; when it breaks, validators mark data Bogus and entire subdomains can become unreachable [@rfc6781]. Rollovers: pre-publish publishes the new ZSK before it signs, four stages, no doubling of the zone; double-signature takes three stages but doubles signatures [@rfc6781]. A KSK rollover needs the parent DS changed and the old DS expired from caches [@rfc6781]. RFC 6781 calls one year a reasonable KSK effectivity period when rolling regularly, and a month reasonable for ZSKs stored online where exposure to compromise is fairly high [@rfc6781]. Removing a key before caches expire the old data causes validation failures [@rfc6781].

### Planning changes (derivation)

Resolvers may hold the old answer for up to the old TTL after your change. So: lower the TTL, wait the old TTL, change the record, verify, then raise the TTL.

```
T0       TTL 86400 -> 300
T0+24h   all caches now hold at most 300 s of old data
T1       change record; old answers die by T1+5 min
T1+      restore TTL once stable
```

## Practical examples

Compare what each delegated server says (output shape only, example domain):

```bash
dig +short NS example.test
dig @ns1.example.test example.test SOA +short   # compare serials across all NS
dig +dnssec example.test A                      # look for RRSIG, ad flag via a validator
```

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| SERVFAIL only on validating resolvers | Broken chain: expired RRSIG [@rfc6781] or DS mismatch (inference) | Query with checking disabled (+cd); if it works, it is DNSSEC |
| Stale answers after a change | Cached old TTL | Query resolver and authoritative separately |
| Secondaries serve old data | Serial not increased or transfer failing [@rfc2182] | Compare SOA serials |
| Outage when one network fails | All NS in one failure domain [@rfc2182] | Map NS addresses to networks |
| Failover too slow | TTL plus health check delay | TTL on the record, health check settings |

## Trade-offs

- **Short vs long TTL.** Short helps change and failover but raises query load and dependence on authoritative uptime.
- **Single vs multiple providers.** Multiple removes a single point of failure but needs record sync and a common feature subset.
- **DNSSEC.** Authenticates answers [@rfc9364] but adds key management and a new way to fail [@rfc6781].
- **Pre-publish vs double-signature.** Pre-publish avoids doubling signatures; double-signature has fewer stages [@rfc6781].

## Troubleshooting

1. Query each authoritative server directly; compare answers and SOA serials.
2. Query a recursive resolver and note the remaining TTL.
3. If only validating resolvers fail, test with checking disabled; inspect signature expiry and the DS at the parent.
4. Check the parent's NS set matches the zone's.
5. Roll back by restoring the old record; wait out the TTL.

## Related topics

- [DNS](topic:dns): resolution, caching, record types.
- [Anycast and global traffic](topic:anycast-global-traffic): how authoritative servers are made globally close.
- [Certificates and PKI](topic:certificates-pki) and [Network attacks](topic:network-attacks).

Defer: NSEC3, algorithm rollover.
