---
domain: networking
topic: certificates-pki
type: notes
title: Certificates and PKI
updated: 2026-12-02
references:
  - id: rfc5280
    title: "RFC 5280: Internet X.509 Public Key Infrastructure Certificate and Certificate Revocation List (CRL) Profile"
    url: https://www.rfc-editor.org/rfc/rfc5280
    org: IETF
    author: D. Cooper et al.
    published: 2008-05
    accessed: 2026-12-02
    section: "4.2.1.9 Basic Constraints; 6.1 Basic Path Validation; 6.1.3 Basic Certificate Processing"
    anchors:
      - quote: "the certificate was valid at the time in question. A certificate MUST NOT appear more than once"
        supports: "path definition: certificate 1 issued by the trust anchor, n is the target, all valid at the time in question"
      - quote: "the subject of certificate x is the issuer of certificate x+1; (b) certificate 1 is issued by the trust anchor"
        supports: "path conditions (a) and (b): subject is next issuer; certificate 1 issued by the trust anchor"
      - quote: "this self-signed certificate is not included as part of the prospective certification path"
        supports: "a self-signed trust anchor is an input, not part of the path"
      - quote: "it gives the maximum number of non-self-issued intermediate certificates that may follow this certificate in a valid certification path"
        supports: "pathLenConstraint limits the intermediates that follow"
      - quote: "then the certified public key MUST NOT be used to verify certificate signatures"
        supports: "without cA asserted the key must not verify certificate signatures"
      - quote: "MUST reject the certificate if it encounters a critical extension it does not recognize"
        supports: "verifier must reject a certificate with an unrecognized critical extension"
      - quote: "A certificate-using system MUST reject the certificate if it encounters a critical extension it does not recognize"
        supports: "Clients must reject certificates with unsupported critical extensions"
    kind: spec
  - id: rfc8555
    title: "RFC 8555: Automatic Certificate Management Environment (ACME)"
    url: https://www.rfc-editor.org/rfc/rfc8555
    org: IETF
    author: R. Barnes et al.
    published: 2019-03
    accessed: 2026-12-02
    section: "7.1.3 Order Objects; 8.3 HTTP Challenge; 8.4 DNS Challenge"
    anchors:
      - quote: "This value MUST have at least 128 bits of entropy"
        supports: "ACME challenge tokens need at least 128 bits of entropy"
      - quote: "the challenge must be completed over HTTP, not HTTPS"
        supports: "http-01 must use plain HTTP"
      - quote: "the server will connect to at least one of the hosts found in the DNS A and AAAA records, at its discretion"
        supports: "http-01: the CA connects to at least one of the A/AAAA addresses, at its discretion"
      - quote: "The returned authorization MUST include the optional \"wildcard\" field, with a value of true"
        supports: "wildcard authorization names the base domain with wildcard: true"
    kind: spec
  - id: le-expiry-emails
    title: "Ending Support for Expiration Notification Emails"
    url: https://letsencrypt.org/2025/01/22/ending-expiration-emails/
    org: Let's Encrypt
    published: 2025-01-22
    accessed: 2026-12-02
    anchors:
      - quote: "We will be ending this service on June 4, 2025."
        supports: "Let's Encrypt expiration emails ended 2025-06-04"
    kind: official-docs
---

## Core ideas

- A certificate binds a name to a public key, signed by an issuer. A client trusts it only if it can build a path from it to a trust anchor it already holds. [@rfc5280]
- Validation is mechanical: each certificate's subject is the next one's issuer, the signature verifies, and every certificate is within its validity period. [@rfc5280]
- Revocation is a separate, weaker check; short lifetimes plus automation are the practical defence (inference).
- ACME automates issuance: the client proves control of a name, then submits a CSR. [@rfc8555]
- Most outages are operational (expired, wrong chain served), not cryptographic (practice, not from a cited source).

## Key mechanisms

- Path conditions (a)-(d): subject of x is issuer of x+1; certificate 1 issued by the trust anchor; last is the target; all valid at the time in question. A self-signed trust anchor is an input, not part of the path. [@rfc5280]
- Basic Constraints marks a CA; without `cA` asserted the key must not verify certificate signatures. `pathLenConstraint` limits following intermediates. [@rfc5280]
- Per-certificate checks include signature, validity period, and "not revoked" via a CRL, status information or out-of-band means. [@rfc5280]
- ACME order: identifiers, authorizations to complete, a `finalize` URL for the CSR, then a `certificate` URL. [@rfc8555]
- `http-01`: serve a file over HTTP (not HTTPS) at the challenged name. `dns-01`: publish a TXT record at `_acme-challenge.<name>`. [@rfc8555]
- Wildcard identifiers (`*.example.org`) are allowed in orders; the authorization is for the base name with `wildcard: true`. [@rfc8555]

## Facts worth remembering

| Fact | Source |
|---|---|
| ACME challenge tokens need at least 128 bits of entropy | [@rfc8555] |
| `http-01` must use plain HTTP; the server connects to at least one of the A/AAAA hosts of the name, at its discretion | [@rfc8555] |
| Clients must reject certificates with unsupported critical extensions | [@rfc5280] |
| Let's Encrypt stopped expiration emails on 2025-06-04 | [@le-expiry-emails] |

## Common misconceptions

- "The server sends the root." The root is the client's trust anchor; a self-signed anchor is not part of the path. [@rfc5280] Servers send leaf plus intermediates.
- "Revocation protects me." Whether it is consulted and how is client policy; the spec leaves the mechanism open (CRL, status info, out-of-band). [@rfc5280]
- "Wildcard means http-01 works." Derived from the challenge definitions: a wildcard needs DNS control (practice, check your CA's rules).

## Practical implications

- Monitor expiry yourself; the CA no longer emails. [@le-expiry-emails]
- Serve the full intermediate chain; test with a client that has no cached intermediates.
- Use `dns-01` for names not reachable over port 80, with a scoped DNS credential.
- Alert on renewal failure well before expiry, not on expiry.

## Terminology

- Trust anchor: a CA key/cert the verifier trusts a priori.
- Intermediate: CA certificate between leaf and anchor.
- CSR: request containing public key and names, signed by the key holder.
- ACME: protocol for automated issuance (RFC 8555).
- CRL: signed list of revoked certificates.
