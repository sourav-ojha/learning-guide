---
domain: networking
topic: kubernetes-networking
type: guide
title: Kubernetes networking
updated: 2026-12-03
references:
  - id: k8s-net
    title: "Kubernetes documentation: Services, Load Balancing, and Networking"
    url: https://kubernetes.io/docs/concepts/services-networking/
    org: Kubernetes
    accessed: 2026-12-03
    section: "The Kubernetes network model"
    kind: official-docs
    anchors:
      - quote: "Pods can communicate with each other directly, without the use of proxies or address translation (NAT)"
        supports: "Pods reach each other across nodes without proxies or NAT"
      - quote: "Pod network namespace setup is handled by system-level software implementing the Container Runtime Interface"
        supports: "The container runtime (via CRI) sets up the pod network namespace; Kubernetes itself implements only part of the model"
      - quote: "The pod network itself is managed by a pod network implementation"
        supports: "A plugin (pod network implementation) provides the pod network"
      - quote: "Kubernetes provides a default implementation of service proxying, called kube-proxy"
        supports: "kube-proxy handles Services by default"
  - id: k8s-service
    title: "Kubernetes documentation: Service"
    url: https://kubernetes.io/docs/concepts/services-networking/service/
    org: Kubernetes
    accessed: 2026-12-03
    section: "Defining a Service; Virtual IP mechanism for Services, using iptables mode"
    kind: official-docs
    anchors:
      - quote: "By default and for convenience, the targetPort is set to the same value as the port field."
        supports: "targetPort defaults to port"
      - quote: "By default and for convenience, the targetPort is set to the same value as the port field."
        supports: "A Service has a selector, a port and a targetPort (targetPort defaults to port)"
      - quote: "This is the default that is used if you don't explicitly specify a type for a Service."
        supports: "Service types: ClusterIP is the default type"
      - quote: "ExternalName Maps the Service to the contents of the externalName field"
        supports: "Service types (ClusterIP default, NodePort, LoadBalancer, ExternalName, headless) are listed in the Service docs"
  - id: k8s-vips
    title: "Kubernetes documentation: Virtual IPs and Service Proxies"
    url: https://kubernetes.io/docs/reference/networking/virtual-ips/
    org: Kubernetes
    accessed: 2026-12-03
    section: "iptables proxy mode"
    kind: official-docs
    anchors:
      - quote: "A backend is chosen (either based on session affinity or randomly)"
        supports: "backend chosen at random unless session affinity applies"
      - quote: "In Kubernetes 1.37, this is iptables"
        supports: "iptables is the default kube-proxy mode in Kubernetes 1.37"
      - quote: "a future version of Kubernetes will change the default to nftables"
        supports: "nftables is planned as a future default kube-proxy mode"
      - quote: "Feature state: Deprecated since Kubernetes v1.35 This proxy mode is only available on Linux nodes. The ipvs proxy mode is deprecated"
        supports: "IPVS mode is deprecated since Kubernetes v1.35"
  - id: k8s-dns
    title: "Kubernetes documentation: DNS for Services and Pods"
    url: https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
    org: Kubernetes
    accessed: 2026-12-03
    section: "Services; Pods"
    kind: official-docs
  - id: k8s-cni
    title: "Kubernetes documentation: Network Plugins"
    url: https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/network-plugins/
    org: Kubernetes
    accessed: 2026-12-03
    section: "Installation; Network Plugin Requirements"
    kind: official-docs
    anchors:
      - quote: "using the cni-bin-dir and network-plugin command-line parameters. These command-line parameters were removed in Kubernetes 1.24"
        supports: "cni-bin-dir and network-plugin flags removed in 1.24"
      - quote: "the Container Runtime must be configured to load the CNI plugins required to implement the Kubernetes network model"
        supports: "The container runtime, not the kubelet, loads the CNI plugins"
      - quote: "Kubernetes also requires the container runtimes to provide a loopback interface"
        supports: "The runtime must provide the loopback interface"
      - quote: "Implementing the loopback interface can be accomplished by re-using the CNI loopback plugin."
        supports: "The loopback interface can reuse the CNI loopback plugin"
      - quote: "If you want to enable hostPort support, you must specify portMappings capability"
        supports: "hostPort needs a plugin with portMappings support"
  - id: k8s-netpol
    title: "Kubernetes documentation: Network Policies"
    url: https://kubernetes.io/docs/concepts/services-networking/network-policies/
    org: Kubernetes
    accessed: 2026-12-03
    section: "The two sorts of pod isolation; The NetworkPolicy resource"
    kind: official-docs
    anchors:
      - quote: "both the egress policy on the source pod and the ingress policy on the destination pod need to allow the connection"
        supports: "both ends must allow"
      - quote: "By default, a pod is non-isolated for ingress; all inbound connections are allowed."
        supports: "Pods are non-isolated by default"
      - quote: "A pod is isolated for ingress if there is any NetworkPolicy that both selects the pod and has"
        supports: "A pod becomes isolated for a direction when a policy selects it and lists that direction"
  - id: k8s-ingress
    title: "Kubernetes documentation: Ingress"
    url: https://kubernetes.io/docs/concepts/services-networking/ingress/
    org: Kubernetes
    accessed: 2026-12-03
    section: "What is Ingress?"
    kind: official-docs
    anchors:
      - quote: "You must have an Ingress controller to satisfy an Ingress."
        supports: "Ingress needs a controller"
  - id: man-resolv
    title: "resolv.conf(5) - Linux manual page"
    url: https://man7.org/linux/man-pages/man5/resolv.conf.5.html
    org: man7.org (Linux man-pages)
    accessed: 2026-12-03
    section: "search; options (ndots)"
    kind: official-docs
    anchors:
      - quote: "Resolver queries having fewer than ndots dots (default is 1) in them will be attempted using each component of the search path in turn"
        supports: "fewer dots than ndots: search path tried in turn"
      - quote: "Sets a threshold for the number of dots which must appear in a name given to res_query(3) (see resolver(3) ) before an initial absolute query will be made."
        supports: "ndots is a dot-count threshold before an initial absolute query is made"
      - quote: "the name will be tried first as an absolute name before any search list elements are appended to it"
        supports: "With enough dots a name is tried first as an absolute name"
---

## Why it matters

Kubernetes turns [container networking](topic:container-networking) into a cluster-wide contract. It explains why a Service IP is a rule on nodes rather than a host, why a DNS lookup for an external name is slow, why a policy silently does nothing, and why an Ingress with no controller routes nothing.

## The 80/20

- **Flat pod network.** Every pod has its own IP; pods talk without NAT [@k8s-net]. Pod IPs are ephemeral.
- **CNI plugin builds it.** Kubernetes delegates the pod network to the plugin [@k8s-cni].
- **Service = virtual IP + proxy rules.** Pods come and go behind a stable address [@k8s-service] [@k8s-vips].
- **DNS names Services**, and search domains plus ndots shape every lookup [@k8s-dns] [@man-resolv].
- **Exposure and policy are separate, optional layers** that each need an implementation [@k8s-ingress] [@k8s-netpol].

Defer: IPVS and nftables internals, BGP-based plugins, Windows specifics, service topology and traffic policies.

## How it works

### The network model

Each pod gets a unique cluster-wide IP; pods reach each other across nodes without proxies or NAT; node agents reach all local pods; containers in a pod share one network namespace and talk over localhost [@k8s-net]. The docs treat pods like VMs for port allocation and discovery [@k8s-net]. Windows host-network pods are an exception [@k8s-net].

### CNI

Kubernetes implements only part of the model: the runtime (via CRI) sets up the pod namespace, a plugin provides the pod network, and kube-proxy handles Services by default [@k8s-net]. The runtime loads CNI plugins; since 1.24 the kubelet no longer does, and the `cni-bin-dir` and `network-plugin` flags were removed [@k8s-cni]. The runtime must provide the loopback interface (reusable from the CNI loopback plugin); hostPort needs a plugin with portMappings support [@k8s-cni]. How a plugin meets the "no NAT between nodes" rule (routing, encapsulation) differs per plugin; see [overlay networks](topic:overlay-networks).

### Services and kube-proxy

A Service has a selector, a `port` and a `targetPort` (defaults to `port`) [@k8s-service]. The controller keeps EndpointSlices matching the selector current [@k8s-service]. Each Service gets a cluster IP implemented by a virtual-IP mechanism [@k8s-service]. kube-proxy watches Services and EndpointSlices and programs each node to redirect traffic for the cluster IP and port to an endpoint [@k8s-vips].

In iptables mode the VIP leads to per-Service rules, then per-endpoint rules using DNAT; a backend is chosen at random unless session affinity applies [@k8s-vips]. ClusterIP traffic keeps the client IP; NodePort and load-balancer traffic alters it [@k8s-vips]. The docs say DNS round-robin was not used because of TTL violations and clients that resolve once [@k8s-vips]. Practical consequence (inference from the rule-based mechanism): the VIP is matched by rules on the nodes for the Service's IP and port, not by a process listening on it [@k8s-vips]. Version note: the docs say iptables is the default kube-proxy mode in Kubernetes 1.37 with nftables planned as a future default, and that IPVS mode is deprecated since v1.35 [@k8s-vips]; some pod network implementations use their own service proxy instead of kube-proxy [@k8s-net].

```
client pod -> 10.96.x.x:80 (virtual) -> node rules -> DNAT
           -> 10.244.y.z:9376 (a pod, any node)
```

Addresses are examples. Service types (ClusterIP default, NodePort, LoadBalancer, ExternalName, headless) are listed in the Service docs [@k8s-service].

### Cluster DNS

A Service resolves at `my-svc.my-namespace.svc.<cluster-domain>`; headless Services resolve to the pods' IPs [@k8s-dns]. kubelet writes each pod's resolv.conf; the docs' example has a cluster DNS nameserver, three search domains and `ndots:5` [@k8s-dns]. A bare `data` expands to `data.<own-namespace>.svc...`, not another namespace [@k8s-dns]. Per resolv.conf(5), a name with fewer dots than ndots is tried with each search-list entry in turn; with enough dots it is tried first as an absolute name [@man-resolv]. For an external name like `api.example.com` (2 dots, below ndots:5), derivation: it is tried with each search suffix first, so extra queries (and NXDOMAIN answers) precede the real one. See [DNS](topic:dns).

### Exposure

`type: LoadBalancer` works with a supported cloud provider [@k8s-net]. Ingress gives HTTP(S) routing by host and path but needs an Ingress controller; the resource alone does nothing [@k8s-ingress]. The Ingress API is stable but frozen, and the project recommends Gateway API [@k8s-ingress]. See [load balancing](topic:load-balancing) and [cloud load balancers](topic:cloud-load-balancers).

### Network policy

Pods are non-isolated by default; a pod becomes isolated for a direction when a policy selects it and lists that direction [@k8s-netpol]. Policies are additive; a connection needs the source's egress and the destination's ingress to allow it [@k8s-netpol]. Enforcement belongs to the network plugin; otherwise the API has no effect [@k8s-netpol] [@k8s-net]. Policies work at L3/L4 [@k8s-net].

## Practical examples

Commands show shape; output is illustrative, not captured.

```
kubectl get svc,endpointslices -l kubernetes.io/service-name=my-svc
kubectl exec -it pod/a -- cat /etc/resolv.conf   # nameserver, search, ndots
kubectl exec -it pod/a -- nslookup my-svc.my-ns
```

Default-deny ingress for a namespace (selecting all pods with empty selector and listing Ingress isolates them, per the isolation rule [@k8s-netpol]):

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: {name: default-deny-ingress}
spec:
  podSelector: {}
  policyTypes: [Ingress]
```

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Service IP times out | No endpoints: selector matches no pods or none ready (derivation from selector/EndpointSlice behaviour) | `kubectl get endpointslices` |
| `targetPort` mismatch | Pod listens on another port than `targetPort` [@k8s-service] | `kubectl exec` and curl the pod IP |
| Policy has no effect | Plugin does not enforce NetworkPolicy [@k8s-netpol] | Test a deny from a throwaway pod |
| Ingress routes nothing | No controller [@k8s-ingress] | Check controller pods and IngressClass |
| Slow or failing external lookups | Search-list expansion with ndots [@k8s-dns] | `resolv.conf`, packet capture of DNS |
| Slow rule updates in large clusters | Per-Service and endpoint iptables rules [@k8s-vips] | Review kube-proxy sync config |
| Stale rules after kube-proxy removed | Rules can persist, in some cases until reboot [@k8s-vips] | Inspect nat table |

## Trade-offs

- **ClusterIP vs headless:** VIP load balancing (a backend is chosen when a client connects) vs clients seeing all pod IPs [@k8s-dns].
- **LoadBalancer per Service vs Ingress or Gateway:** one provider load balancer each, vs shared L7 routing that needs a controller [@k8s-net] [@k8s-ingress].
- **Ingress vs Gateway API:** Ingress is frozen; Gateway API is the recommended direction [@k8s-ingress].
- **Lower ndots or FQDNs:** fewer wasted queries, but short names stop working for non-qualified lookups (derivation).

## Troubleshooting

1. Pod to pod by IP works? If not, the CNI plugin or node routing.
2. Pod to Service IP: check EndpointSlices, then `targetPort`.
3. By name: `resolv.conf`, then lookup full `svc.ns.svc.cluster-domain` name.
4. External access: controller or provider load balancer present?
5. Selective failures: list NetworkPolicies selecting both pods; remember both directions [@k8s-netpol].

## Related topics

- [Container networking](topic:container-networking): the per-host primitives.
- [Service mesh and gateways](topic:service-mesh-gateways): L7 layered on top.
- [Load balancing](topic:load-balancing), [DNS](topic:dns).

Defer: IPVS and nftables modes, plugin comparisons.
