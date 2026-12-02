---
domain: networking
topic: zero-trust
type: guide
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

## Why it matters

Perimeter security treats the internal network as trusted: once on the VPN or in the VPC, a host reaches most things. Stolen credentials or one compromised host then reach many systems. Zero trust moves the decision from where a request comes from to who and what is asking, per request.

## The 80/20

- Location is not trust: inside the old perimeter gets the same scrutiny as outside [@nist800207].
- Decisions are per session and per resource, with least privilege; access to one resource gives none to another [@nist800207].
- Policy is dynamic: identity, device posture and context feed each decision [@nist800207].
- Architecture splits into decide (policy engine and administrator) and enforce (enforcement point) [@nist800207].
- Migration starts with an inventory of assets, subjects and flows, then proceeds incrementally [@nist800207].

Defer: vendor product comparisons, software-defined perimeter specifics, device-trust tooling.

## How it works

### What it replaces

Perimeter model: a firewall boundary and broad internal reachability (see [firewalls and segmentation](topic:firewalls-segmentation)). The standard's tenets replace that with: every data source and service is a resource; communication secured regardless of location; per-session access; dynamic policy; continuous posture monitoring; strict dynamic authentication and authorisation before access [@nist800207].

### Decision and enforcement

A policy engine decides, a policy administrator establishes the communication channel, and an enforcement point on the path admits or blocks [@nist800207]. In the agent/gateway deployment, an agent on the device directs traffic to the enforcement point and a gateway in front of the resource accepts only approved paths [@nist800207]. A cloud-hosted service may supply the engine and administrator [@nist800207]. This is the shape of an identity-aware proxy: the request is authenticated and authorised at the proxy, not by the network it arrived on (our summary of the model; the standard does not use that term in the sections read).

```
 device+agent -> [PEP/gateway] -> resource
                    |   ^
                    v   | allow/deny, channel config
                 policy administrator <-> policy engine
                                            ^ identity, posture, context
```

### Per-request authorisation

Each request is evaluated on client identity (user account or service identity), asset state and environmental attributes such as time and network location, which remain inputs but not proof [@nist800207]. Reevaluation may be triggered by time, a new resource request, modification or anomalous activity [@nist800207]. For service-to-service traffic, mutual authentication is the usual way to give workloads an identity: [mTLS](topic:mtls), [service mesh](topic:service-mesh-gateways).

### Incremental migration

Surveying assets, subjects, data flows and workflows is the precondition; incomplete knowledge leads to business-process failures where the engine denies requests for missing information [@nist800207]. The standard also notes that privileged accounts often hold blanket permission in legacy architectures and need extra scrutiny [@nist800207].

## Practical examples

### A phased plan (derivation, not from the standard)

1. Inventory resources, users, service accounts and who talks to what.
2. Put one low-risk internal web application behind an identity-aware proxy; keep the old path open.
3. Observe denied-in-simulation decisions, fix attributes, then enforce.
4. Replace VPN-wide reach with per-application access ([VPNs](topic:vpn-tunneling)).
5. Add service identity and per-service policy east-west.
6. Remove the old path last.

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Legitimate requests denied | Incomplete inventory or attributes [@nist800207] | Decision logs: which attribute was missing |
| Everything stops during an outage | Decision point is a dependency (inference) | Test with the policy engine unreachable |
| Access persists after compromise | Trust evaluated once, not re-evaluated [@nist800207] | Session lifetime and reevaluation triggers |
| Old path still open | Perimeter left in place (inference) | Reach resource from the old network without the proxy |

## Trade-offs

- Strict per-request policy raises security and operational burden: more attributes, more denials to debug (inference).
- Agent/gateway model needs device agents; managed devices only [@nist800207].
- Centralised decision service is simple to audit but a critical dependency (inference).

## Troubleshooting

1. Find the decision record for the failed request.
2. Identify which identity, device or context attribute failed policy.
3. Check the path: does traffic actually pass through the enforcement point?
4. Check the asset is in inventory [@nist800207].
5. If the proxy is fine, treat as a normal network problem ([troubleshooting method](topic:troubleshooting-method)).

## Related topics

- [mTLS](topic:mtls): workload identity.
- [Firewalls and segmentation](topic:firewalls-segmentation): the perimeter model replaced.
- [Service mesh and gateways](topic:service-mesh-gateways): enforcement for services.
- [VPNs](topic:vpn-tunneling): the access method zero trust narrows.
