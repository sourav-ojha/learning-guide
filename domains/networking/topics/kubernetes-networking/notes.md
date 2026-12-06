---
domain: networking
topic: kubernetes-networking
type: notes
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
  - id: k8s-service
    title: "Kubernetes documentation: Service"
    url: https://kubernetes.io/docs/concepts/services-networking/service/
    org: Kubernetes
    accessed: 2026-12-03
    section: "Defining a Service; Virtual IP mechanism for Services, using iptables mode"
    kind: official-docs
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
      - quote: "though in those cases the client IP address does get altered"
        supports: "ClusterIP keeps client IP; NodePort and load-balancer traffic alters it"
  - id: k8s-dns
    title: "Kubernetes documentation: DNS for Services and Pods"
    url: https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
    org: Kubernetes
    accessed: 2026-12-03
    section: "Services; Pods"
    kind: official-docs
    anchors:
      - quote: "search <namespace>.svc.cluster.local svc.cluster.local cluster.local options ndots:5"
        supports: "docs example resolv.conf has ndots:5"
  - id: k8s-cni
    title: "Kubernetes documentation: Network Plugins"
    url: https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/network-plugins/
    org: Kubernetes
    accessed: 2026-12-03
    section: "Installation; Network Plugin Requirements"
    kind: official-docs
    anchors:
      - quote: "These command-line parameters were removed in Kubernetes 1.24"
        supports: "cni-bin-dir and network-plugin flags removed in 1.24"
  - id: k8s-netpol
    title: "Kubernetes documentation: Network Policies"
    url: https://kubernetes.io/docs/concepts/services-networking/network-policies/
    org: Kubernetes
    accessed: 2026-12-03
    section: "The two sorts of pod isolation; The NetworkPolicy resource"
    kind: official-docs
    anchors:
      - quote: "By default, a pod is non-isolated for ingress; all inbound connections are allowed."
        supports: "pods non-isolated for ingress by default"
      - quote: "By default, a pod is non-isolated for egress; all outbound connections are allowed."
        supports: "pods non-isolated for egress by default"
      - quote: "both the egress policy on the source pod and the ingress policy on the destination pod need to allow the connection"
        supports: "Both source egress and destination ingress must allow a connection"
      - quote: "Network policies do not conflict; they are additive."
        supports: "policies are additive"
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
---

## Core ideas

- Every pod gets a unique cluster-wide IP and all pods reach all pods without NAT or proxies [@k8s-net].
- Kubernetes defines the model; a **CNI plugin** supplies the pod network [@k8s-cni] [@k8s-net].
- A **Service** is a stable virtual IP over changing pods; kube-proxy programs each node to redirect it to an endpoint [@k8s-service] [@k8s-vips].
- Cluster DNS names Services and expands short names via search domains [@k8s-dns].
- Pods accept all traffic until a NetworkPolicy selects them, and only a supporting plugin enforces it [@k8s-netpol].

## Key mechanisms

- **Pod network.** One private network namespace per pod, shared by its containers (localhost works between them) [@k8s-net].
- **CNI.** The container runtime loads the plugins; since Kubernetes 1.24 the kubelet no longer manages them [@k8s-cni]. The runtime must provide the loopback interface (it can reuse the CNI loopback plugin); hostPort support needs the portMappings capability, for example via the portmap plugin [@k8s-cni].
- **Service.** Selector picks pods; the controller maintains EndpointSlices; the cluster IP is virtual [@k8s-service].
- **kube-proxy (iptables mode).** Service IP, then per-Service rules, then per-endpoint DNAT rules; backend chosen at random unless session affinity is set [@k8s-vips].
- **Exposure.** Ingress (frozen API; Gateway API recommended) needs a controller [@k8s-ingress]; Gateway API is the newer path [@k8s-net].

## Facts worth remembering

| Fact | Value |
|---|---|
| Service DNS name | `svc.ns.svc.<cluster-domain>` [@k8s-dns] |
| Headless Service | No cluster IP; the name resolves to pod IPs [@k8s-dns] |
| Pod resolv.conf (docs example) | search `<ns>.svc.cluster.local svc.cluster.local cluster.local`, `ndots:5` [@k8s-dns] |
| Service `targetPort` | Defaults to `port` [@k8s-service] |
| ClusterIP source IP | Not rewritten; NodePort and LB traffic alters it [@k8s-vips] |
| Policy default | Non-isolated for ingress and for egress until a policy selects the pod for that direction [@k8s-netpol] |
| Policy composition | Additive union; both source egress and destination ingress must allow [@k8s-netpol] |

## Common misconceptions

- **"The Service IP is on an interface."** It is virtual, implemented by proxy rules [@k8s-service] [@k8s-vips].
- **"NetworkPolicy always works."** Without a supporting plugin the API exists but has no effect [@k8s-net] [@k8s-netpol].
- **"An Ingress resource exposes the app."** It has no effect without a controller [@k8s-ingress].
- **"Short names cost nothing."** Per resolv.conf(5), a name with fewer than ndots dots is tried with each search domain in turn; enough dots and it is tried as an absolute name first [@man-resolv].

## Practical implications

- Reach same-namespace Services by short name, other namespaces by `name.ns` [@k8s-dns].
- Start with a default-deny policy per namespace and add allows; verify the plugin enforces it [@k8s-netpol].
- Large clusters: iptables rule volume grows per Service and endpoint; tune sync settings or consider other modes [@k8s-vips].

## Terminology

| Term | Meaning |
|---|---|
| CNI | Container Network Interface: plugin API for pod networking |
| EndpointSlice | Object listing the backends of a Service |
| kube-proxy | Node agent that programs Service forwarding |
| Headless Service | Service without a virtual IP |
| Gateway API | Newer API for exposing Services |
