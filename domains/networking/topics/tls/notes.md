---
domain: networking
topic: tls
type: notes
title: TLS
updated: 2026-11-30
word_budget: 900
references:
  - id: rfc8446
    title: "RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3"
    url: https://www.rfc-editor.org/rfc/rfc8446
    org: IETF
    author: E. Rescorla
    published: 2018-08
    accessed: 2026-11-30
    section: "1, 1.2, 2, 2.1-2.3, 4.2, 4.2.1, 4.2.10, 4.4.2, 4.6.1, 5, 5.1, 5.4, 6, 6.2, 8, 9.2, D.4, E.3, E.5"
    kind: spec
    anchors:
      - quote: "Servers MUST NOT use any value greater than 604800 seconds (7 days)"
        supports: "Server-issued ticket lifetime is at most 7 days (604800 s)"
      - quote: "The length MUST NOT exceed 2^14 bytes"
        supports: "Max plaintext per record is 2^14 bytes"
      - quote: "a certificate that specifies a trust anchor MAY be omitted from the chain"
        supports: "The root may be omitted from the server's chain"
  - id: rfc5246
    title: "RFC 5246: The Transport Layer Security (TLS) Protocol Version 1.2"
    url: https://www.rfc-editor.org/rfc/rfc5246
    org: IETF
    author: T. Dierks, E. Rescorla
    published: 2008-08
    accessed: 2026-11-30
    section: "7.3 Handshake Protocol Overview"
    kind: spec
  - id: rfc6066
    title: "RFC 6066: Transport Layer Security (TLS) Extensions: Extension Definitions"
    url: https://www.rfc-editor.org/rfc/rfc6066
    org: IETF
    author: D. Eastlake 3rd
    published: 2011-01
    accessed: 2026-11-30
    section: "3 Server Name Indication"
    kind: spec
    anchors:
      - quote: "Literal IPv4 and IPv6 addresses are not permitted"
        supports: "SNI cannot carry an IP literal"
  - id: rfc7301
    title: "RFC 7301: Transport Layer Security (TLS) Application-Layer Protocol Negotiation Extension"
    url: https://www.rfc-editor.org/rfc/rfc7301
    org: IETF
    author: S. Friedl, A. Popov, A. Langley, E. Stephan
    published: 2014-07
    accessed: 2026-11-30
    section: "1 Introduction; 3.1; 3.2 Protocol Selection"
    kind: spec
    anchors:
      - quote: "the server SHALL respond with a fatal \"no_application_protocol\" alert"
        supports: "No ALPN overlap yields fatal no_application_protocol alert"
      - quote: "no_application_protocol(120)"
        supports: "Alert no_application_protocol has code 120"
  - id: rfc9113
    title: "RFC 9113: HTTP/2"
    url: https://www.rfc-editor.org/rfc/rfc9113
    org: IETF
    author: M. Thomson (Ed.), C. Benfield (Ed.)
    published: 2022-06
    accessed: 2026-11-30
    section: "3.1 HTTP/2 Version Identification; 3.2 Starting HTTP/2 for https URIs; 9.2 Use of TLS Features"
    kind: spec
    anchors:
      - quote: "Implementations of HTTP/2 MUST use TLS version 1.2"
        supports: "HTTP/2 over TLS requires TLS 1.2 or higher"
      - quote: "The TLS implementation MUST support the Server Name Indication (SNI)"
        supports: "HTTP/2 TLS implementations must support SNI"
  - id: rfc5280
    title: "RFC 5280: Internet X.509 Public Key Infrastructure Certificate and Certificate Revocation List (CRL) Profile"
    url: https://www.rfc-editor.org/rfc/rfc5280
    org: IETF
    author: D. Cooper, S. Santesson, S. Farrell, S. Boeyen, R. Housley, W. Polk
    published: 2008-05
    accessed: 2026-11-30
    section: "4.2.1.9 Basic Constraints; 6.1 Basic Path Validation; 6.1.3"
    kind: spec
  - id: rfc9525
    title: "RFC 9525: Service Identity in TLS"
    url: https://www.rfc-editor.org/rfc/rfc9525
    org: IETF
    author: P. Saint-Andre, R. Salz
    published: 2023-11
    accessed: 2026-11-30
    section: "1.3 Overview of Recommendations; 6.3 Matching the DNS Domain Name Portion; 6.4"
    kind: spec
    anchors:
      - quote: "The wildcard character appears only as the complete content of the left-most label"
        supports: "Wildcard only as the whole left-most label"
      - quote: "A wildcard in a presented identifier can only match one label in a reference identifier."
        supports: "A wildcard matches one label only"
      - quote: "Wildcard certificates automatically vouch for any single-label hostnames within their domain, but not multiple levels of domains."
        supports: "Wildcard certificates do not cover multiple levels, e.g. a.b.example.com"
  - id: rfc8996
    title: "RFC 8996: Deprecating TLS 1.0 and TLS 1.1"
    url: https://www.rfc-editor.org/rfc/rfc8996
    org: IETF
    author: K. Moriarty, S. Farrell
    published: 2021-03
    accessed: 2026-11-30
    section: "4 Do Not Use TLS 1.0; 5 Do Not Use TLS 1.1"
    kind: spec
    anchors:
      - quote: "TLS 1.0 MUST NOT be used. Negotiation of TLS 1.0 from any version of TLS MUST NOT be permitted."
        supports: "TLS 1.0 must not be used or negotiated"
      - quote: "TLS 1.1 MUST NOT be used. Negotiation of TLS 1.1 from any version of TLS MUST NOT be permitted."
        supports: "TLS 1.1 must not be used or negotiated"
  - id: rfc9325
    title: "RFC 9325: Recommendations for Secure Use of Transport Layer Security (TLS) and Datagram Transport Layer Security (DTLS)"
    url: https://www.rfc-editor.org/rfc/rfc9325
    org: IETF
    author: Y. Sheffer, P. Saint-Andre, T. Fossati
    published: 2022-11
    accessed: 2026-11-30
    section: "3.1.1, 3.4, 3.7, 3.8, 3.10"
    kind: spec
    anchors:
      - quote: "MUST prefer to negotiate TLS 1.3 over earlier versions of TLS"
        supports: "If TLS 1.3 is implemented it must be preferred"
      - quote: "keys MUST be changed regularly, e.g., once every week"
        supports: "Ticket-encryption keys must be rotated regularly"
  - id: rfc8470
    title: "RFC 8470: Using Early Data in HTTP"
    url: https://www.rfc-editor.org/rfc/rfc8470
    org: IETF
    author: M. Thomson, M. Nottingham, W. Tarreau
    published: 2018-09
    accessed: 2026-11-30
    section: "4 Using Early Data in HTTP Clients; 5.1 The Early-Data Header Field; 5.2 The 425 (Too Early) Status Code"
    kind: spec
    anchors:
      - quote: "MUST NOT send unsafe methods (or methods whose safety is not known) in early data"
        supports: "Unsafe methods must not be sent in early data"
  - id: rfc9849
    title: "RFC 9849: TLS Encrypted Client Hello"
    url: https://www.rfc-editor.org/rfc/rfc9849
    org: IETF
    author: E. Rescorla, K. Oku, N. Sullivan, C. A. Wood
    published: 2026-03
    accessed: 2026-11-30
    section: "1 Introduction; 3.2 Encrypted ClientHello (ECH)"
    kind: spec
  - id: openssl-s-client
    title: "openssl-s_client (OpenSSL master documentation)"
    url: https://docs.openssl.org/master/man1/openssl-s_client/
    org: OpenSSL Project
    accessed: 2026-11-30
    section: "OPTIONS (-connect, -servername, -showcerts, -alpn, -sess_out, -sess_in, -verify_return_error); NOTES; HISTORY"
    kind: official-docs
    anchors:
      - quote: "designed to continue the handshake after any certificate verification errors"
        supports: "s_client continues after verification errors"
  - id: node-tls
    title: "Node.js documentation: TLS (SSL)"
    url: https://nodejs.org/api/tls.html
    org: OpenJS Foundation
    accessed: 2026-11-30
    section: "X509 certificate error codes; Session resumption; tls.connect(options); tls.DEFAULT_MIN_VERSION"
    kind: official-docs
    anchors:
      - quote: "default: 'TLSv1.2' , unless changed using CLI options"
        supports: "tls.DEFAULT_MIN_VERSION default is TLSv1.2"
      - quote: "verified against the list of supplied CAs. An 'error' event is emitted if verification fails; err.code contains the OpenSSL error code. Default: true"
        supports: "tls.connect rejectUnauthorized verifies the server certificate; default true"
      - quote: "unable to verify the first certificate"
        supports: "Verify error code UNABLE_TO_VERIFY_LEAF_SIGNATURE means the first certificate could not be verified"
  - id: node-cli
    title: "Node.js documentation: Command-line API"
    url: https://nodejs.org/api/cli.html
    org: OpenJS Foundation
    accessed: 2026-11-30
    section: "NODE_EXTRA_CA_CERTS=file; NODE_TLS_REJECT_UNAUTHORIZED=value; --use-bundled-ca, --use-openssl-ca; --use-system-ca"
    kind: official-docs
    anchors:
      - quote: "variable is only read when the Node.js process is first launched"
        supports: "NODE_EXTRA_CA_CERTS is read once at startup"
  - id: node-errors
    title: "Node.js documentation: Errors"
    url: https://nodejs.org/api/errors.html
    org: OpenJS Foundation
    accessed: 2026-11-30
    section: "ERR_TLS_CERT_ALTNAME_INVALID; OpenSSL Error Codes"
    kind: official-docs
  - id: curl-manpage
    title: "curl.1 the man page"
    url: https://curl.se/docs/manpage.html
    org: curl project
    accessed: 2026-11-30
    section: "--write-out; --resolve; --connect-to; --cacert; --insecure; --tls-earlydata; --tlsv1.2; --tls-max"
    kind: official-docs
    anchors:
      - quote: "the time, in seconds, it took from the start until the SSL/SSH/etc connect/handshake to the remote host was completed"
        supports: "time_appconnect is measured from the start to handshake completion"
      - quote: "the time, in seconds, it took from the start until the TCP connect to the remote host (or proxy) was completed"
        supports: "time_connect is measured from the start to TCP connect completion"
      - quote: "provide a custom address for a specific host and port pair"
        supports: "--resolve overrides the address for a host and port"
---

## Core ideas

- TLS gives a byte stream three properties: **server authentication, confidentiality, integrity**, against an attacker who controls the network. Client authentication is optional [@rfc8446].
- It does **not** hide IP addresses, the server name (SNI is cleartext in the ClientHello), or record sizes and timing [@rfc8446] [@rfc9849].
- A TLS 1.3 handshake costs **one round trip**; TLS 1.2 costs two [@rfc8446] [@rfc5246]. Resumption skips the certificate; 0-RTT skips the wait but is replayable [@rfc8446].
- Authentication = a certificate chain the client can link to a root **in its own trust store**, a name match against the SAN, and proof the server holds the private key [@rfc5280] [@rfc9525] [@rfc8446].
- **SNI** tells the server which certificate to serve; **ALPN** negotiates the application protocol (`h2`, `http/1.1`) inside the handshake [@rfc6066] [@rfc7301].
- TLS protects one hop; each hop behind a proxy is a separate session.

## Key mechanisms

**TLS 1.3 full handshake** [@rfc8446]:

```
C -> S  ClientHello: versions, suites, key_share, SNI, ALPN   cleartext
S -> C  ServerHello: version, key_share                      cleartext
        {EncryptedExtensions} {Certificate}
        {CertificateVerify} {Finished}                       encrypted
C -> S  {Finished} + [application data]
S -> C  [NewSessionTicket] ...                               later
```

- `key_share` in the first message is what removes a round trip versus TLS 1.2.
- CertificateVerify: signature over the transcript, proves key possession. Finished: MAC over the transcript, proves nothing was altered. A wrong `key_share` guess costs one more round trip (HelloRetryRequest).

**Resumption (PSK)**: server issues a ticket after the handshake; client presents it next time; no certificate is sent. Same round trips as a full 1.3 handshake, less data and CPU. Forward secrecy only if an (EC)DHE exchange is added [@rfc8446].

**0-RTT**: request sent with the ClientHello under PSK-derived keys. Not forward secret; replayable. HTTP rules: clients send only safe methods, intermediaries add `Early-Data: 1`, servers may answer `425 Too Early` [@rfc8446] [@rfc8470].

**Chain validation (client)** [@rfc5280] [@rfc9525]:

1. Build leaf -> intermediate(s) -> trusted root; verify each signature.
2. Every certificate within its validity period; issuers have `cA` set.
3. Hostname matches a SAN `dNSName`; Common Name ignored; `*` only as the whole left-most label, one label deep.

**SNI / ALPN**: both travel in the ClientHello. ALPN's answer is in EncryptedExtensions in TLS 1.3 [@rfc8446].

## Facts worth remembering

| Fact | Source |
|---|---|
| Max plaintext per record: 2^14 bytes | [@rfc8446] |
| TLS 1.3 records carry legacy version `0x0303`; real version is in `supported_versions` | [@rfc8446] |
| Server `ticket_lifetime`: at most 7 days (604800 s) | [@rfc8446] |
| Server's certificate first; trust anchor may be omitted. Inference: send intermediates | [@rfc8446] |
| SNI cannot carry an IP literal | [@rfc6066] |
| ALPN ID for HTTP/2: `h2`; HTTP/2 over TLS needs TLS 1.2+ and SNI support | [@rfc9113] |
| No ALPN overlap: server sends fatal alert `no_application_protocol` (120) | [@rfc7301] |
| Alerts: `handshake_failure` 40, `protocol_version` 70, `unknown_ca` 48, `unrecognized_name` 112 | [@rfc8446] |
| TLS 1.0 and 1.1 must not be used or negotiated | [@rfc8996] |
| Node default minimum version: TLS 1.2; `rejectUnauthorized` default `true` | [@node-tls] |
| Node: bundled Mozilla CA snapshot; `--use-system-ca` adds the OS store | [@node-cli] |
| curl: handshake time = `time_appconnect - time_connect` (inference) | [@curl-manpage] |

## Common misconceptions

- **"HTTPS hides which site I visit."** The hostname is visible in SNI (and usually DNS) unless ECH is in use [@rfc9849].
- **"Resumption makes TLS 1.3 faster by a round trip."** It saves the certificate and signature; only 0-RTT removes the round trip [@rfc8446].
- **"0-RTT is free speed."** Early data can be replayed; send no unsafe methods in it [@rfc8470] [@rfc8446].
- **"It works in my browser."** Trust is per client. A server that omits its intermediate can fail in Node with `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, documented there as "Unable to verify the first certificate" (the missing-intermediate cause is inference) [@node-tls].
- **"`*.example.com` covers everything under example.com."** One label only, so not `a.b.example.com` [@rfc9525]. Inference: it needs a label to match, so not the apex.
- **"s_client connected, so the certificate is fine."** `s_client` continues after verification errors by design [@openssl-s-client].

## Practical implications

- Serve the full chain (leaf + intermediates). Check with `openssl s_client -connect host:443 -servername host`: count the entries under "Certificate chain" [@openssl-s-client].
- Always pass `-servername` (or use `curl --resolve`) when testing by IP, or you test the default certificate, not yours [@openssl-s-client] [@curl-manpage].
- Private CA in Node: `NODE_EXTRA_CA_CERTS=/path/ca.pem`, read once at startup. Passing `ca` replaces the default roots. `NODE_TLS_REJECT_UNAUTHORIZED=0` removes server authentication entirely [@node-cli].
- Map errors before guessing: `CERT_HAS_EXPIRED` (also check the clock), `ERR_TLS_CERT_ALTNAME_INVALID` (wrong certificate or missing SNI), `SELF_SIGNED_CERT_IN_CHAIN` (private CA or intercepting proxy) [@node-tls] [@node-errors].
- Behind a load balancer, resumption needs ticket keys shared across nodes and rotated regularly, e.g. weekly [@rfc9325]. Baseline: support TLS 1.2; prefer 1.3 if implemented [@rfc9325].
- Termination options: edge (plaintext inside), re-encrypt (check that the proxy verifies the backend; encryption alone authenticates nobody), passthrough (no L7 features).

## Terminology

| Term | Definition |
|---|---|
| key_share | ClientHello/ServerHello extension carrying ephemeral (EC)DHE public values |
| PSK / session ticket | Key from an earlier connection, identified by a ticket, used to resume |
| 0-RTT / early data | Application data sent with the ClientHello on resumption; replayable |
| Forward secrecy | Later compromise of long-term or ticket keys does not expose past sessions |
| Trust anchor / root | CA certificate the client trusts a priori, held in its trust store |
| Intermediate | CA certificate between leaf and root; sent by the server |
| SAN | subjectAltName: the certificate field holding the names it is valid for |
| SNI | `server_name` extension: hostname the client wants, sent in cleartext |
| ALPN | Extension negotiating the application protocol within the handshake |
| ECH | Encrypted Client Hello (RFC 9849, 2026): hides SNI [@rfc9849] |

Next: [Certificates and PKI](topic:certificates-pki), [Mutual TLS](topic:mtls), [HTTP versions](topic:http-versions), [QUIC](topic:quic). Builds on [TCP](topic:tcp) and [HTTP](topic:http).
