---
domain: networking
topic: mtls
type: guide
title: Mutual TLS and service identity
updated: 2026-12-02
references:
  - id: rfc8446
    title: "RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3"
    url: https://www.rfc-editor.org/rfc/rfc8446
    org: IETF
    author: E. Rescorla
    published: 2018-08
    accessed: 2026-12-02
    section: "4.3.2 Certificate Request; 4.4.2 Certificate; 4.4.2.4 Receiving a Certificate Message; 4.4.3 Certificate Verify"
    kind: spec
    anchors:
      - quote: "The client MUST send a Certificate message if and only if the server has requested client authentication via a CertificateRequest message"
        supports: "Client Certificate is sent only if the server sent a CertificateRequest"
      - quote: "the server MAY at its discretion either continue the handshake without client authentication or abort the handshake with a \"certificate_required\" alert"
        supports: "Empty client Certificate: server may continue unauthenticated or abort with certificate_required"
      - quote: "the server MAY at its discretion either continue the handshake (considering the client unauthenticated) or abort the handshake"
        supports: "Server may tolerate an unacceptable client chain, treating the client as unauthenticated"
      - quote: "Clients MUST send this message whenever authenticating via a certificate (i.e., when the Certificate message is non-empty)"
        supports: "A non-empty client Certificate must be followed by CertificateVerify"
      - quote: "This message is used to provide explicit proof that an endpoint possesses the private key corresponding to its certificate"
        supports: "CertificateVerify proves possession of the private key"
  - id: spiffe-svid
    title: "The X509-SVID (SPIFFE standard)"
    url: https://github.com/spiffe/spiffe/blob/main/standards/X509-SVID.md
    org: SPIFFE
    accessed: 2026-12-02
    section: "2. SPIFFE ID; 3.1. Leaf Certificates; 3.2. Signing Certificates"
    kind: spec
    anchors:
      - quote: "An X.509 SVID MUST contain exactly one URI SAN"
        supports: "SVID carries the workload ID as exactly one URI SAN"
      - quote: "Validators encountering an SVID containing more than one URI SAN MUST reject the SVID."
        supports: "Validators reject an SVID with more than one URI SAN"
      - quote: "Leaf certificate SPIFFE IDs MUST have a non-root path component."
        supports: "Leaf SPIFFE IDs need a non-root path"
      - quote: "An X.509 SVID signing certificate is one which has set keyCertSign in the key usage extension"
        supports: "Signing certificates set keyCertSign (key usage extension)"
      - quote: "That is to say, it is a CA certificate."
        supports: "Signing certificates have cA=true, i.e. are CA certificates"
  - id: rfc8705
    title: "RFC 8705: OAuth 2.0 Mutual-TLS Client Authentication and Certificate-Bound Access Tokens"
    url: https://www.rfc-editor.org/rfc/rfc8705
    org: IETF
    accessed: 2026-12-02
    section: "2. Mutual TLS for OAuth Client Authentication"
    kind: spec
    anchors:
      - quote: "The requirement of mutual TLS for client authentication is determined by the authorization server, based on policy or configuration for the given client"
        supports: "mTLS requirement for OAuth client auth is set by the authorization server per client"
  - id: rfc5280
    title: "RFC 5280: Internet X.509 Public Key Infrastructure Certificate and Certificate Revocation List (CRL) Profile"
    url: https://www.rfc-editor.org/rfc/rfc5280
    org: IETF
    author: D. Cooper et al.
    published: 2008-05
    accessed: 2026-12-02
    section: "6.1 Basic Path Validation"
    kind: spec
    anchors:
      - quote: "The selection of a trust anchor is a matter of policy"
        supports: "Client chain validates to a trust anchor chosen by policy/configuration"
      - quote: "Valid paths begin with certificates issued by a trust anchor."
        supports: "Path validation starts from a trust anchor"
---

## Why it matters

mTLS lets a service know which workload is calling, using the transport rather than a bearer secret. It explains handshake failures between services (`certificate_required`, `bad certificate`) and the outages that follow when a workload certificate expires and nothing rotated it.

## The 80/20

1. mTLS is TLS plus a server-sent `CertificateRequest` and a client `Certificate` and `CertificateVerify`. [@rfc8446]
2. The server decides what happens when the client has no valid certificate: abort or continue unauthenticated. [@rfc8446]
3. The client chain is validated like any other: path to a trust anchor you configured for clients. [@rfc5280]
4. Identity is a name in the certificate (for SPIFFE, one URI SAN). Authorization is a separate policy keyed on it. [@spiffe-svid]
5. The hard part is issuance and rotation at scale, not the handshake.

Defer: certificate-bound OAuth tokens, mesh control planes, post-handshake client auth.

## How it works

### Handshake delta

```
 Client                                Server
   |------------- ClientHello ------------>|
   |<-- ServerHello, EncryptedExtensions --|
   |<-- CertificateRequest (optional) -----|   <- the mTLS trigger
   |<------ Certificate, CertificateVerify-|
   |------- Certificate, CertificateVerify>|   <- only if requested
   |<-------------- Finished ------------->|
```

The client sends a Certificate message if and only if requested; if non-empty, `CertificateVerify` proves it holds the private key. [@rfc8446] An empty client Certificate lets the server either continue without client auth or abort with `certificate_required`; an unacceptable chain can likewise be tolerated at the server's discretion. [@rfc8446] So "optional" versus "required" mTLS is a server setting, and a misconfigured optional mode silently admits anonymous clients.

### Workload identity

SPIFFE's X.509 SVID puts the workload ID in exactly one URI SAN; validators must reject more than one. Leaf IDs need a non-root path; signing certificates are CAs with `keyCertSign`. [@spiffe-svid] Name-based identity decouples trust from IP addresses and hostnames, which change with scheduling.

### Issuance and rotation (design guidance, not from a cited source)

- Issue short-lived certificates from an internal CA to the workload, bound to attested identity.
- Rotate before expiry and reload without restart; reload failure is the typical outage.
- Keep CA key use narrow; distribute trust bundles separately from leaves.
Basics of issuance: [Certificates and PKI](topic:certificates-pki).

### Where it applies

OAuth uses mTLS client certificates as client credentials, required per client by policy at the authorization server. [@rfc8705]

## Practical examples

A local server that demands a client certificate, and a client that presents one (standard flags; output not captured, so none is shown):

```sh
# server demanding a client cert (OpenSSL flags; output not captured)
openssl s_server -cert srv.pem -key srv.key -CAfile clients-ca.pem -Verify 1
# client
curl --cert client.pem --key client.key --cacert srv-ca.pem https://host:4433/
```

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Handshake aborts, `certificate_required` | Client sent none | Client logs; `s_client` without `-cert` [@rfc8446] |
| `bad certificate` | Chain not trusted by server, or expired | Check client chain against server's client-CA bundle |
| Anonymous requests succeed | Verify mode optional | Test without a cert |
| Mass failures at one time | Shared rotation deadline passed | Cert `notAfter` across fleet |
| Backend sees proxy identity | Proxy terminated mTLS | Inspect what the proxy forwards |

## Trade-offs

- Terminate at the edge or sidecar: central policy and observability, but identity beyond the proxy depends on forwarded data you must trust; see [proxies](topic:proxies).
- Passthrough: end-to-end identity, but the proxy can only route at L4 (by connection metadata).
- Long-lived certificates: simple, painful to revoke. Short-lived: need reliable automation.

## Troubleshooting

1. `openssl s_client -connect host:port -cert c.pem -key c.key` and read the alert.
2. Verify client chain against the server's CA bundle (`openssl verify -CAfile`).
3. Check dates and clocks.
4. Confirm which hop terminates TLS.

## Related topics

- [Certificates and PKI](topic:certificates-pki): validation and issuance.
- [Forward and reverse proxies](topic:proxies): termination versus passthrough.
- [Zero trust](topic:zero-trust), [Service mesh and gateways](topic:service-mesh-gateways): where mTLS is deployed at scale. Defer both until the handshake is clear.
