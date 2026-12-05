---
domain: networking
topic: mtls
type: notes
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
      - quote: "An X.509 SVID signing certificate is one which has set"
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
---

## Core ideas

- mTLS is ordinary TLS where the server also asks the client for a certificate. [@rfc8446]
- The server initiates it: a `CertificateRequest` follows `EncryptedExtensions`. [@rfc8446]
- The client proves key possession with `CertificateVerify`. [@rfc8446]
- Whether a missing or untrusted client certificate aborts the handshake is the server's choice. [@rfc8446]
- Identity must be mapped from the certificate to an authorization decision; the handshake alone does not do that.

## Key mechanisms

- Client sends a `Certificate` message if and only if the server requested client authentication. [@rfc8446]
- A non-empty client `Certificate` must be followed by `CertificateVerify`. [@rfc8446]
- Empty client Certificate: the server may continue unauthenticated or abort with `certificate_required`. [@rfc8446]
- SPIFFE X.509 SVIDs carry the workload ID as exactly one URI SAN; validators reject more than one. [@spiffe-svid]
- OAuth can use mTLS client certificates as client credentials; the requirement is set by the authorization server per client. [@rfc8705]

## Facts worth remembering

| Fact | Source |
|---|---|
| Server MAY continue after an unacceptable client chain (considering it unauthenticated) | [@rfc8446] |
| SVID leaf SPIFFE IDs must have a non-root path | [@spiffe-svid] |
| SVID signing certs set `keyCertSign` and `cA=true` | [@spiffe-svid] |

## Common misconceptions

- "mTLS rejects bad clients by default." A server may deliberately continue unauthenticated; enforcement is configuration. [@rfc8446]
- "mTLS = authorization." It authenticates; policy is separate.
- "Terminating mTLS at a proxy keeps identity." The backend sees only what the proxy forwards (see [proxies](topic:proxies)).

## Practical implications

- Decide the verify mode: required versus optional.
- Rotation is the real cost: short-lived certificates, automated issuance.
- Passthrough keeps end-to-end identity; termination centralises policy but needs a trusted way to pass identity on.

## Terminology

- Workload identity: a verifiable name for a process, not a host.
- SVID: SPIFFE Verifiable Identity Document. [@spiffe-svid]
- SAN: Subject Alternative Name extension.
