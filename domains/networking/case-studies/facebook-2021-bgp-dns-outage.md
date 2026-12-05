---
domain: networking
type: case-study
title: "Facebook, 4 October 2021: a backbone change that took DNS off the internet"
summary: A maintenance command disconnected Meta's backbone; its authoritative DNS servers then withdrew their own BGP routes by design, so every Facebook, Instagram and WhatsApp name stopped resolving for about six hours.
topics: [dns, bgp, dns-operations, anycast-global-traffic]
organization: Meta (Facebook)
kind: incident
event_date: 2021-10-04
updated: 2026-11-30
references:
  - id: meta-update
    title: "Update about the October 4th outage"
    url: https://engineering.fb.com/2021/10/04/networking-traffic/outage/
    org: Meta
    author: Santosh Janardhan
    published: 2021-10-04
    accessed: 2026-11-30
    kind: engineering
  - id: meta-details
    title: "More details about the October 4 outage"
    url: https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/
    org: Meta
    author: Santosh Janardhan
    published: 2021-10-05
    accessed: 2026-11-30
    kind: engineering
  - id: cloudflare-view
    title: "Understanding how Facebook disappeared from the Internet"
    url: https://blog.cloudflare.com/october-2021-facebook-outage/
    anchors:
      - quote: "DNS resolvers worldwide handling 30x more queries than usual"
        supports: "about 30 times normal DNS query volume at resolvers worldwide"
      - quote: "The vast majority of our DNS requests kept resolving in under 10ms"
        supports: "most 1.1.1.1 queries answered in under 10 ms"
      - quote: "probably due to expired TTLs having to resort to the Facebook nameservers and timeout"
        supports: "tail latency probably due to expired TTLs"
      - quote: "1.1.1.1, 8.8.8.8, and other major public DNS resolvers started issuing (and caching) SERVFAIL responses"
        supports: "public resolvers returned and cached SERVFAIL"
      - quote: "at around 15:40 UTC we saw a peak of routing changes from Facebook"
        supports: "spike of BGP updates around 15:40"
    org: Cloudflare
    author: Celso Martinho, Tom Strickx
    published: 2021-10-04
    accessed: 2026-11-30
    kind: engineering
---

This case study draws on two kinds of source and keeps them apart: Meta's own account of its systems [@meta-update][@meta-details], and Cloudflare's observations from outside Meta's network, as an operator of a public recursive resolver and a BGP peer [@cloudflare-view]. Cloudflare had no view of Meta's internals; Meta's posts give no timestamps.

## Context

Meta describes its infrastructure as two tiers joined by a private backbone. Large data centers hold the machines that store data and run the services. Smaller facilities connect the backbone to the wider internet and to users. The backbone itself is "tens of thousands of miles of fiber-optic cables" linking all of these sites, with routers deciding where traffic goes [@meta-details]. A request from an app reaches the nearest facility and is carried over the backbone to a larger data center [@meta-details].

Taking parts of the backbone offline for maintenance (fibre repair, added capacity, router software updates) is routine work, according to the post [@meta-details].

The smaller facilities also answer DNS queries. Meta's authoritative name servers sit at well-known IP addresses that are announced to the rest of the internet with BGP [@meta-details].

## What happened

**Meta's account** (no times given):

1. During a routine maintenance job, a command was issued to assess the availability of global backbone capacity. It unintentionally took down all backbone connections, effectively disconnecting Meta's data centers globally [@meta-details].
2. Meta's tooling audits such commands to prevent this kind of mistake, but a bug in the audit tool stopped it from blocking the command [@meta-details].
3. The DNS locations, unable to reach the data centers, withdrew their BGP advertisements. The DNS servers were still running but could no longer be reached from the internet [@meta-details].
4. Engineers could not reach the data centers through the normal network or the out-of-band network, and internal tools were broken by the loss of DNS. People were sent on site [@meta-details].
5. The backbone was restored and services were brought back gradually [@meta-details].

Meta's first post, written the same day, described the cause more briefly as configuration changes on the backbone routers that coordinate traffic between data centers [@meta-update].

**Cloudflare's external timeline** (UTC, 4 October 2021) [@cloudflare-view]:

| Time | Observation |
|---|---|
| about 15:40 | A spike of BGP routing updates from Facebook's network (AS32934), mostly withdrawals |
| about 15:50 | `facebook.com` stops resolving on the 1.1.1.1 resolver |
| 15:51 | Cloudflare opens an internal incident, at first suspecting its own resolver |
| 15:58 | Cloudflare notes that Facebook has stopped announcing the routes to its DNS prefixes |
| about 21:00 | Renewed BGP activity from Facebook's network, peaking at 21:17 |
| 21:20 | `facebook.com` resolves again on 1.1.1.1 |
| 21:28 | Facebook appears reconnected and DNS works; the services themselves needed more time |

From the first withdrawals to DNS working again is a little under six hours on Cloudflare's clock. Meta's posts do not state a duration.

## System behavior

### A health check that removed the DNS servers

Meta's DNS servers are built to withdraw their BGP advertisements when they cannot reach the data centers, on the reasoning that this indicates an unhealthy network connection at that location [@meta-details]. Presumably (the post does not spell it out) this exists so that one broken site drops out of rotation and resolvers reach a healthy one. With the whole backbone down, every DNS location made the same judgement at once and all of them withdrew [@meta-details].

This is [BGP](topic:bgp) doing what it was told. Once the announcements were gone, other networks had no route to the name servers' addresses. Cloudflare saw the prefixes `185.89.218.0/23` and `129.134.30.0/23` disappear from routing tables, and notes that other Facebook address space was still routed but was of little use without names [@cloudflare-view].

### What resolvers and clients did

With no route to any authoritative server for the zones, recursive resolvers could not complete lookups. Cloudflare reports that 1.1.1.1, 8.8.8.8 and other large public resolvers began returning, and caching, `SERVFAIL`; its post shows this for `facebook.com` and `whatsapp.com` [@cloudflare-view]. This is the SERVFAIL case described in the [DNS guide](topic:dns): the name is not known to be absent, the resolver simply cannot get an answer. Records already in resolver caches would have gone on being served until their TTLs ran out; Cloudflare says slower tail latencies on its resolver were probably due to expired TTLs forcing queries to name servers that then timed out [@cloudflare-view].

Clients did not accept the failure. Cloudflare describes two sources of retries: applications that retry aggressively on error, and people reloading pages and reopening apps. DNS resolvers worldwide were handling about 30 times more queries than usual [@cloudflare-view]. Most queries were still answered in under 10 ms, with the tail percentiles degraded [@cloudflare-view]. Cloudflare also observed more DNS queries for other social and messaging platforms as people moved elsewhere [@cloudflare-view].

### Why it also broke the tools needed to fix it

Meta states that the total loss of DNS broke many of the internal tools normally used to investigate and resolve outages, and that the out-of-band network was down as well [@meta-details]. The first post makes the same point: the underlying cause affected internal tools and systems, which complicated diagnosis and repair [@meta-update]. Neither post lists which tools, or explains why the out-of-band network depended on the same failure.

## Root cause

Meta's stated chain of causes [@meta-details]:

1. **Trigger:** a maintenance command that unintentionally took down every backbone connection.
2. **Failed safeguard:** an audit tool meant to stop such commands had a bug and did not stop it.
3. **Amplifier:** DNS servers designed to withdraw their BGP routes when they lose contact with the data centers did so everywhere at once, turning a backbone outage into the disappearance of every name.

Meta states there was no malicious activity and no evidence that user data was compromised [@meta-update]. The posts do not describe the command, the nature of the audit-tool bug, or the configuration involved.

## Resolution

Remote repair was not available, so engineers went to the data centers. Physical and system security slowed them: the sites are hard to get into, and the hardware is designed to be hard to modify even with physical access. Activating the secure access procedures took additional time [@meta-details]. Once on site, engineers debugged the issue and restored the backbone [@meta-details].

Bringing traffic back was treated as a separate risk. Individual data centers had reported power consumption dropping by tens of megawatts, and reversing that suddenly could stress electrical systems and caches [@meta-details]. Meta credits its "storm" drills, in which a service, data center or region is taken offline deliberately, for the practice needed to return load gradually; services came back without further system-wide failures [@meta-details].

## Lessons from the source

Meta's own conclusions [@meta-details]:

- It had never run a storm exercise that simulated the global backbone going offline, and intends to find ways to simulate such events.
- The security hardening that protects the data centers and routers slowed recovery from a failure that was self-inflicted rather than malicious. Meta judges the trade worthwhile: stronger day-to-day security in exchange for slower recovery from a rare event.
- It will strengthen testing, drills and overall resilience, and a full review was under way.

Cloudflare's closing remark is about the internet rather than Meta: it is a system of many interdependent networks and protocols, and this incident was a reminder of how much depends on them working together [@cloudflare-view].

## Applying it

- **Ask what your health checks do when everything fails together.** A check that removes an unhealthy instance is sound when failures are independent. When every instance loses the same dependency, the same logic removes all of them. For any automatic withdrawal (DNS failover records, load balancer target health, route announcements), decide the behaviour when all members are unhealthy; serving from a possibly broken site is often better than serving from nowhere. Check what your load balancer does when every target is unhealthy.
- **Authoritative DNS is a dependency of everything, including recovery.** List the tools you would use during an outage (VPN, SSO, bastion hostnames, dashboards, the deploy system, chat) and trace what each needs to resolve. If the answer is "the zone that is down", keep a path that does not: break-glass access by IP address, a second DNS provider for operational names, runbooks stored somewhere reachable.
- **SERVFAIL is not NXDOMAIN, and clients behave differently around it.** During this outage resolvers returned SERVFAIL and clients retried hard. Client code that retries DNS failures without backoff multiplies load on resolvers you share with everyone else. Bound retries and add backoff and jitter ([timeouts and retries](topic:timeouts-retries)).
- **TTLs decide how long you survive your own DNS outage.** Short TTLs give fast failover and mean that cached answers vanish within minutes of the authoritative servers becoming unreachable. If a name rarely changes, a longer TTL buys time. The sources do not give Facebook's TTLs, so this is a general point, not a finding about the incident.
- **Out-of-band access has to be out of band.** Verify that the emergency path shares no routing, DNS or authentication dependency with the thing it is meant to rescue, and test it by actually using it.
- **Guard rails are code and have bugs.** A validation tool in front of a dangerous command is one layer. Staged rollout of network changes, with a small blast radius first, limits the damage when the validator is wrong. Meta's post does not say whether this command was staged.
- **Plan the restart, not only the repair.** Cold caches and synchronized reconnects make the first minutes after recovery the second-most dangerous part. Ramp traffic deliberately, as Meta did.
- **Recognising the pattern from outside:** names fail with SERVFAIL from every public resolver, and `dig +trace` stalls at the zone's own name servers. That combination points at the authoritative servers or the routes to them, not at your resolver. See [DNS operations](topic:dns-operations) and [Anycast and global traffic](topic:anycast-global-traffic) for how name servers are made reachable.
