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
    anchors:
      - quote: "Envoy proxies are the only Istio components that interact with data plane traffic"
        supports: "In sidecar mode Envoy is the only Istio component on the data plane traffic path"
      - quote: "acts as a certificate authority (CA) and generates certificates to allow secure mTLS communication in the data plane"
        supports: "istiod acts as the CA for workload mTLS certificates"
      - quote: "converts high level routing rules that control traffic behavior into Envoy-specific configurations, and propagates them to the sidecars at runtime"
        supports: "istiod translates routing rules into Envoy config pushed at runtime"
      - quote: "setup retries, failovers, circuit breakers, and fault injection"
        supports: "Envoy-enabled resiliency features include retries, circuit breakers and fault injection"
      - quote: "enforce access control and rate limiting defined through the configuration API"
        supports: "rate limiting is listed among Envoy-enabled security features"
      - quote: "staged rollouts with %-based traffic split"
        supports: "percentage-based traffic splitting"
      - quote: "allows you to add Istio capabilities to an existing deployment without requiring you to rearchitect or rewrite code"
        supports: "mesh features without app changes"
  - id: istio-ambient
    title: "Istio documentation: Ambient mode overview"
    url: https://istio.io/latest/docs/ambient/overview/
    org: Istio
    accessed: 2026-12-02
    section: "Overview; ztunnel; waypoint proxies"
    kind: official-docs
    anchors:
      - quote: "per-node layer 4 (L4) proxy, and optionally a per-namespace layer 7 (L7) proxy"
        supports: "ambient uses a per-node L4 proxy plus optional per-namespace L7 proxy"
      - quote: "is written in Rust and is intentionally scoped to handle L3 and L4 functions such as mTLS, authentication, L4 authorization and telemetry"
        supports: "ztunnel is Rust and does mTLS, L4 authorization and L4 telemetry"
      - quote: "does not terminate workload HTTP traffic or parse workload HTTP headers"
        supports: "ztunnel does not terminate HTTP or inspect headers"
      - quote: "HTTP CONNECT-based traffic tunneling protocol called HBONE"
        supports: "ztunnel tunnels with HBONE (HTTP CONNECT)"
      - quote: "run outside of application pods. They are installed, upgraded, and scale independently from applications"
        supports: "waypoints run outside app pods, scaled and upgraded independently"
      - quote: "while heavier than the ztunnel overlay alone"
        supports: "waypoints are heavier than ztunnel alone"
      - quote: "use cases requiring advanced traffic management and L7 networking features will require deployment of a waypoint"
        supports: "waypoints needed for L7 features"
      - quote: "pods and workloads using sidecar mode can co-exist within the same mesh as pods that use ambient mode"
        supports: "ambient and sidecar workloads can coexist"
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
- **Envoy features.** Dynamic service discovery, load balancing, TLS termination, HTTP/2 and gRPC proxying, circuit breakers, health checks, percentage-based traffic splitting, fault injection, rich metrics [@istio-arch]. The page also lists retries, failovers and rate limiting among features Envoy proxies enable [@istio-arch].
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
