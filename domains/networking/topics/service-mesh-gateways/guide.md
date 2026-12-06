---
domain: networking
topic: service-mesh-gateways
type: guide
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

## Why it matters

Once services call each other over [load balancers](topic:load-balancing), every team re-implements timeouts, retries, [mTLS](topic:mtls) and metrics. Gateways and meshes centralise these in proxies. They also add hops, config and a control plane that can fail, so the decision to adopt one deserves scrutiny. This guide uses Istio's documentation as the concrete example; other meshes differ in details.

## The 80/20

- **Three roles.** API gateway and ingress proxy sit at the edge; a mesh sits between services (derivation from common usage; the sources opened here describe Istio's mesh only).
- **Data plane vs control plane.** Proxies carry traffic; the control plane configures them and handles service discovery and certificate management [@istio-arch].
- **What you get:** circuit breakers, traffic splitting, fault injection, mTLS, metrics, without rewriting application code [@istio-arch]; retries and rate limiting are also listed there as Envoy-enabled features [@istio-arch].
- **What it costs:** an extra proxy hop per call, proxy resources, and misconfiguration risk (derivation).
- **Sidecar vs ambient** is a cost and granularity trade-off [@istio-ambient].

Defer: Wasm extensions, multi-cluster meshes, specific gateway products.

## How it works

### Roles

| Role | Where | Typical concerns |
|---|---|---|
| API gateway | Edge, client to platform | Auth, rate limits, routing, API versions (derivation) |
| Ingress proxy | Cluster edge | Host and path routing into [Kubernetes](topic:kubernetes-networking) |
| Mesh | Service to service | mTLS, retries, telemetry, policy |

Boundaries blur: the same Envoy-based proxy technology can serve several roles (inference; the cited page describes only sidecars).

### Data plane and control plane

In sidecar mode Envoy runs beside each service and is the only Istio component that interacts with data plane traffic [@istio-arch]. istiod translates high-level routing rules into Envoy config pushed at runtime, abstracts service discovery, and acts as the CA for workload mTLS certificates [@istio-arch].

```
         istiod (config, certs)
        /          |          \
   [proxy]      [proxy]      [proxy]      data plane
   app A  ====> app B  ====> app C
```

Because proxies keep their last config, a control plane outage should affect changes, not live traffic. The opened docs do not state this, so treat it as a question to test.

### What the proxy adds

Envoy supplies dynamic service discovery, load balancing, circuit breakers, health checks, fault injection, percentage-based traffic splitting, HTTP/2 and gRPC proxying, TLS termination and rich metrics; the same page also lists retries, failovers and rate limiting among the features Envoy proxies enable [@istio-arch]. Retry behaviour is governed by the rules in [timeouts and retries](topic:timeouts-retries): only idempotent work is safe to retry, and layered retries multiply.

### Ambient mode

Ambient runs Istio on a per-node L4 proxy (ztunnel) with an optional per-namespace L7 proxy [@istio-ambient]. ztunnel, written in Rust, does mTLS, L4 authorization and L4 telemetry, and does not terminate HTTP or inspect headers; it tunnels with HBONE (HTTP CONNECT) [@istio-ambient]. Waypoints are Envoy deployments outside app pods, scaled and upgraded independently, needed for L7 authorization, routing and telemetry [@istio-ambient]. Ambient and sidecar workloads can coexist [@istio-ambient].

## Practical examples

Illustrative sketch of a mesh retry policy (field names follow Istio's VirtualService concept; check the version you run):

```yaml
http:
- route: [{destination: {host: orders}}]
  retries: {attempts: 2, perTryTimeout: 2s}
```

Worked arithmetic (derivation): if the app retries 3 times and the mesh retries 3 times, one user request can become 9 upstream attempts under failure.

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Retry storm during partial outage | Retries at several layers (derivation) | Compare attempt counts at each layer |
| New latency floor | Extra proxy hops (derivation) | Compare with and without proxy on one path |
| Certificate or identity errors | mTLS certs come from the control plane CA [@istio-arch] | Check proxy cert status and clock |
| Config not applied | Control plane pushes config to proxies [@istio-arch] | Check proxy sync status in your mesh tooling |
| L7 policy ignored in ambient | Only ztunnel in path, so L4 only [@istio-ambient] | Is a waypoint attached? |
| Upgrades disrupt apps | Sidecars live in app pods (derivation); waypoints are installed, upgraded and scaled independently [@istio-ambient] | Review rollout |

## Trade-offs

- **No mesh vs mesh:** a mesh gives uniform policy and telemetry across languages; libraries avoid the extra hop and control plane (judgement).
- **Sidecar vs ambient:** ambient needs no per-pod proxy and lets you adopt L4 first, adding L7 per namespace; the docs call waypoints heavier than ztunnel alone [@istio-ambient].
- **Gateway vs mesh:** if the need is edge routing and auth, a gateway is the smaller step.
- **Justification test (judgement):** many services, several languages, a real mTLS or policy requirement, and a team to operate it.

## Troubleshooting

1. Locate the hop: client, gateway, sidecar or waypoint, server.
2. Compare proxy access logs with app logs; a request missing in one side points to routing or policy.
3. Check the proxy received current config from the control plane.
4. Check retries and timeouts at every layer.
5. For mTLS failures, check certificate validity and workload identity.

## Related topics

- [Load balancing](topic:load-balancing), [mTLS](topic:mtls), [timeouts and retries](topic:timeouts-retries)
- [Kubernetes networking](topic:kubernetes-networking): the substrate meshes run on.
- [Zero trust](topic:zero-trust): mesh identity as one building block.

Defer: product comparisons, Wasm, multi-cluster.
