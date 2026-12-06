---
domain: networking
topic: certificates-pki
type: guide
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
      - quote: "for all x in {1, ..., n-1}, the subject of certificate x is the issuer of certificate x+1"
        supports: "path definition: each subject is the next certificate's issuer (name chaining)"
      - quote: "When the trust anchor is provided in the form of a self-signed certificate, this self-signed certificate is not included as part of the prospective certification path"
        supports: "a self-signed anchor is an input to validation, not part of the path"
      - quote: "The certificate issuer name is the working_issuer_name"
        supports: "basic certificate processing checks that the issuer name matches the expected issuer"
      - quote: "it gives the maximum number of non-self-issued intermediate certificates that may follow this certificate in a valid certification path"
        supports: "pathLenConstraint caps non-self-issued intermediates that may follow"
      - quote: "then the certified public key MUST NOT be used to verify certificate signatures"
        supports: "without cA asserted the key must not verify certificate signatures"
      - quote: "MUST reject the certificate if it encounters a critical extension it does not recognize"
        supports: "verifier must reject a certificate with an unrecognized critical extension"
      - quote: "This may be determined by obtaining the appropriate CRL"
        supports: "not-revoked may be determined by CRL, status information or out-of-band means"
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
      - quote: "the challenge must be completed over HTTP, not HTTPS"
        supports: "http-01 must use plain HTTP"
      - quote: "the server will connect to at least one of the hosts found in the DNS A and AAAA records, at its discretion"
        supports: "http-01: the CA connects to at least one of the A/AAAA addresses, at its discretion"
      - quote: "The returned authorization MUST include the optional \"wildcard\" field, with a value of true"
        supports: "wildcard authorization names the base domain with wildcard: true"
      - quote: "The server SHOULD follow redirects when dereferencing the URL."
        supports: "the server SHOULD follow redirects but a blocked path fails"
    kind: spec
  - id: rfc8446
    title: "RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3"
    url: https://www.rfc-editor.org/rfc/rfc8446
    org: IETF
    author: E. Rescorla
    published: 2018-08
    accessed: 2026-12-02
    section: "4.4.2 Certificate; 4.4.2.4 Receiving a Certificate Message"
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

## Why it matters

Every `https://` call, every service-to-service call and every `x509: certificate signed by unknown authority` error depends on one question: can the verifier build a trusted path from the presented certificate to something it already trusts? The production failures are almost all operational: an expired leaf, a missing intermediate, a renewal job that silently stopped.

## The 80/20

1. A certificate is a signed binding of names to a public key. Trust comes from a path to a trust anchor held locally, not from the certificate itself. [@rfc5280]
2. The server presents leaf plus intermediates; the client supplies the anchor. A missing intermediate is a frequent chain bug (practice, not from a cited source).
3. Validity is checked against the verifier's clock. Expiry and clock skew look identical to the client (inference: both fail the validity-period check). [@rfc5280]
4. Automate issuance with ACME and alert on renewal failure; do not rely on CA reminders. [@rfc8555] [@le-expiry-emails]
5. Revocation exists but is weak in practice; short lifetimes and automation carry the load (inference; practice, not from a cited source).

Defer: policy extensions, name constraints, CT logs, OCSP stapling internals.

## How it works

### What a client checks

RFC 5280 defines a path as certificates 1..n where each subject is the next issuer, certificate 1 is issued by the trust anchor, n is the target, and all were valid at the time in question. A self-signed anchor is an input to validation, not part of the path. [@rfc5280] For each certificate the verifier checks the signature, that the validity period includes now, that it is not revoked, and that the issuer name matches. [@rfc5280]

```
  [Root CA]  (in client trust store, NOT sent)
      |  signs
  [Intermediate CA]   (sent by server)
      |  signs
  [Leaf: example.org] (sent by server)
```

CA-ness is explicit: Basic Constraints must assert `cA` for a key to verify certificate signatures, and `pathLenConstraint` caps how many non-self-issued intermediates may follow. [@rfc5280] A verifier that meets an unsupported critical extension must reject the certificate. [@rfc5280]

TLS carries the chain in the Certificate message; deciding validity is left to RFC 5280. [@rfc8446] Name matching (SAN against the requested host) and key-usage policy are enforced by the TLS library; this guide does not cite the hostname-matching rules, see [TLS](topic:tls).

### Issuance with ACME

The client creates an order naming identifiers; the CA returns authorizations to satisfy; once they are valid the client POSTs a CSR to the order's `finalize` URL and then fetches the certificate. [@rfc8555]

| Challenge | Client proves control by | Notes |
|---|---|---|
| `http-01` | Serving a key-authorization file at a path on the name | Must be plain HTTP; CA connects to at least one A/AAAA address [@rfc8555] |
| `dns-01` | TXT record `_acme-challenge.<name>` holding a digest | Needs DNS write access [@rfc8555] |

A wildcard identifier is permitted; its authorization names the base domain with `wildcard: true`. [@rfc8555]

### Revocation

The path algorithm requires "not revoked", determinable from a CRL, status information or out-of-band means. [@rfc5280] That is all the cited sections fix; whether a given client fetches, caches or fails open is client behaviour I did not verify here, so treat revocation as best-effort.

## Practical examples

Inspect what a server actually sends (commands are standard OpenSSL; output not captured here):

```sh
openssl s_client -connect example.org:443 -servername example.org -showcerts </dev/null
openssl x509 -noout -subject -issuer -dates -ext subjectAltName -in leaf.pem
```

Check the chain the server sends contains the leaf and intermediates but need not contain the root.

Worked example (practice, derived): a 90-day certificate renewed at day 60 leaves 30 days to notice failures. Choose the renewal point so several retries fit before expiry.

## Failure modes

| Symptom | Cause | Confirm |
|---|---|---|
| Works in browser, fails in `curl`/Java/Go | Server omits intermediate; browser had it cached or fetched it | `openssl s_client -showcerts` shows only the leaf |
| Sudden outage at a round timestamp | Leaf expired; renewal job failed | `-dates` on the served cert |
| Valid cert rejected on one host | Host clock wrong | Compare `date -u` to the cert dates [@rfc5280] |
| Renewal fails behind a WAF or a rule that blocks the challenge path | `http-01` is validated over HTTP, not HTTPS; the server SHOULD follow redirects but a blocked path fails | Fetch the challenge path over port 80 [@rfc8555] |
| Renewal fails for internal names | CA cannot reach them | Switch to `dns-01` |
| Nobody warned you | CA expiry emails ended 2025-06-04 | Own monitoring [@le-expiry-emails] |

## Trade-offs

- `http-01` is simple but needs public port 80; `dns-01` reaches private names and wildcards but puts a DNS-write credential on the issuing host. Scope it narrowly.
- Wildcards cut certificate counts but widen the blast radius of one key.
- Terminating TLS at an edge simplifies renewal to one place; see [Forward and reverse proxies](topic:proxies).
- Short lifetimes reduce reliance on revocation but make automation mandatory.

## Troubleshooting

1. Get the served chain with `openssl s_client -showcerts`; count certificates.
2. Check each certificate's issuer equals the next subject. [@rfc5280]
3. Check `notBefore`/`notAfter` and the local clock.
4. Check the client's trust store, not the server's.
5. For renewal failures read the ACME client's log, then test the challenge path or TXT record from outside.

## Related topics

- [TLS](topic:tls): where the chain is carried and verified.
- [Mutual TLS and service identity](topic:mtls): the same machinery for client certificates.
- [DNS operations](topic:dns-operations): `dns-01` depends on it.

Defer: certificate policies, name constraints, Certificate Transparency, private-CA design.
