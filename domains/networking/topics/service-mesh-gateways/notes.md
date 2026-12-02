---
domain: networking
topic: service-mesh-gateways
type: notes
title: API gateways and service meshes
updated: 2026-12-02
references:
  - id: istio-arch
    title: "Istio documentation: Architecture"
    url: https://istio.io/latest/docs/ops/deployment/architecture/
    org: Istio
    accessed: 2026-12-02
    section: "Components"
    kind: official-docs
  - id: istio-ambient
    title: "Istio documentation: Ambient mode overview"
    url: https://istio.io/latest/docs/ambient/overview/
    org: Istio
    accessed: 2026-12-02
    section: "Overview; ztunnel; waypoint proxies"
    kind: official-docs
---

## Core ideas

- A mesh moves cross-cutting traffic concerns (routing, retries, mTLS, telemetry) out of application code into proxies [@istio-arch].
- Split: **data plane** proxies carry traffic; a **control plane** configures them [@istio-arch].
- Roles (derivation, common usage rather than a single source): an ingress proxy or API gateway handles north-south traffic at the edge; a mesh handles east-west traffic between services.
- Every proxy hop adds latency, resources and a new failure source (derivation).
- Ambient mode replaces per-pod sidecars with a per-node L4 proxy plus optional L7 proxies [@istio-ambient].

## Key mechanisms

- **Sidecar (Istio).** An Envoy proxy beside each service; the only Istio components that touch data plane traffic [@istio-arch].
- **Control plane (istiod).** Translates routing rules into proxy config, abstracts service discovery, and acts as CA issuing certificates for mTLS [@istio-arch].
- **Envoy features.** Dynamic service discovery, load balancing, TLS termination, HTTP/2 and gRPC proxying, circuit breakers, health checks, percentage-based traffic splitting, fault injection, rich metrics [@istio-arch]. Retries and rate limiting are common mesh/gateway features but not listed on that page.
- **Ambient.** ztunnel per node does L3/L4: mTLS, L4 authorization, L4 telemetry, no HTTP parsing; waypoint proxies (Envoy, outside app pods) add L7 [@istio-ambient].

## Facts worth remembering

| Fact | Value |
|---|---|
| ztunnel transport | HBONE, HTTP CONNECT-based tunnel [@istio-ambient] |
| ztunnel language | Rust [@istio-ambient] |
| Waypoint | Envoy; scaled and upgraded independently of apps [@istio-ambient] |
| Mixed mode | Ambient and sidecar workloads can share a mesh [@istio-ambient] |
| Adoption path | No mesh, L4 secure overlay, per-namespace L7 [@istio-ambient] |

## Common misconceptions

- **"A mesh is only needed for mTLS."** mTLS needs a CA and workload identity; the mesh also brings routing and telemetry, with their cost [@istio-arch].
- **"Ambient has no proxies."** It has a per-node proxy and optional waypoints [@istio-ambient].
- **"Retries in the mesh are free resilience."** Retries multiply load and need idempotent requests (see [timeouts and retries](topic:timeouts-retries)).
- **"The control plane is in the request path."** It pushes config; proxies carry traffic [@istio-arch].

## Practical implications

- Decide the problem first: edge routing needs a gateway or ingress, not a mesh.
- Mesh is justified when many services need uniform mTLS, policy or telemetry that libraries cannot deliver consistently (judgement).
- Do not stack retry policies in app, mesh and gateway without a budget.
- Expect extra hops to appear in latency and resource budgets (derivation; measure in your environment).

## Terminology

| Term | Meaning |
|---|---|
| Data plane | Proxies carrying traffic |
| Control plane | Component distributing config and certificates |
| Sidecar | Proxy running next to each workload |
| ztunnel | Ambient per-node L4 proxy |
| Waypoint | Ambient L7 Envoy deployment |
| East-west / north-south | Service-to-service vs client-to-cluster traffic |
