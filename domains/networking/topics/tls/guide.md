---
domain: networking
topic: tls
type: guide
title: TLS
updated: 2026-12-05
word_budget: 3200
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
      - quote: "Clients MUST NOT cache tickets for longer than 7 days"
        supports: "Clients must not cache a ticket for more than 7 days, whatever ticket_lifetime says"
      - quote: "Servers MUST NOT use any value greater than 604800 seconds (7 days)"
        supports: "Server-chosen ticket_lifetime is capped at 7 days"
      - quote: "As the server is authenticating via a PSK, it does not send a Certificate or a CertificateVerify message"
        supports: "PSK resumption sends no Certificate or CertificateVerify, saving bytes and signature work"
      - quote: "Protection against replay for ordinary TLS 1.3 1-RTT data is provided via the server's Random value, but 0-RTT data does not depend on the ServerHello"
        supports: "0-RTT data lacks the replay protection ordinary data has"
      - quote: "The length MUST NOT exceed 2^14 bytes"
        supports: "Record plaintext limited to 2^14 bytes (backs the record-protocol sentence)"
      - quote: "The sender's certificate MUST come in the first CertificateEntry in the list"
        supports: "The server sends its certificate first, followed by its intermediates; certificate failures are detected by the client"
      - quote: "The length MUST NOT exceed 2^14 bytes"
        supports: "Records hold at most 2^14 bytes of plaintext"
      - quote: "Clients MUST only resume if the new SNI value is valid for the server certificate presented in the original session"
        supports: "A client must not resume under an SNI the original certificate does not cover"
      - quote: "a certificate that specifies a trust anchor MAY be omitted from the chain"
        supports: "The root (trust anchor) may be omitted because the client must already have it"
      - quote: "it SHOULD send an appropriate fatal alert and MUST close the connection"
        supports: "Sending an alert is only a SHOULD, so some peers simply close without naming the offending parameter"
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
        supports: "IP literals are not permitted in SNI"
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
        supports: "No ALPN overlap yields no_application_protocol alert"
      - quote: "then the server SHALL respond with a fatal \"no_application_protocol\" alert"
        supports: "With no overlap the server must send the fatal no_application_protocol alert"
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
      - quote: "The TLS implementation MUST support the Server Name Indication (SNI)"
        supports: "HTTP/2 requires TLS implementations to support SNI"
      - quote: "clients MUST send the server_ name TLS extension unless an alternative mechanism to indicate the target host is used"
        supports: "Clients must send server_name for a domain-name target unless another mechanism indicates the host"
  - id: rfc5280
    title: "RFC 5280: Internet X.509 Public Key Infrastructure Certificate and Certificate Revocation List (CRL) Profile"
    url: https://www.rfc-editor.org/rfc/rfc5280
    org: IETF
    author: D. Cooper, S. Santesson, S. Farrell, S. Boeyen, R. Housley, W. Polk
    published: 2008-05
    accessed: 2026-11-30
    section: "4.2.1.9 Basic Constraints; 6.1 Basic Path Validation; 6.1.3"
    kind: spec
    anchors:
      - quote: "the subject of certificate x is the issuer of certificate x+1"
        supports: "Path validation: each certificate subject is the next issuer"
      - quote: "the certificate was valid at the time in question"
        supports: "Every certificate must be valid at validation time"
      - quote: "the CA boolean indicates whether the certified public key may be used to verify certificate signatures"
        supports: "basicConstraints cA flag gates signing certificates"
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
        supports: "Wildcard only valid as the whole left-most label"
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
      - quote: "TLS 1.0 MUST NOT be used. Negotiation of TLS 1.0 from any version of TLS MUST NOT be permitted"
        supports: "TLS 1.0 must not be used or negotiated"
      - quote: "TLS 1.1 MUST NOT be used"
        supports: "TLS 1.1 must not be used (section 5 repeats the negotiation ban)"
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
      - quote: "keys MUST be changed regularly, e.g., once every week"
        supports: "Session ticket encryption keys must be rotated regularly"
      - quote: "a server that does not recognize the presented server name SHOULD NOT continue the handshake and instead SHOULD fail with a fatal-level"
        supports: "Server that does not recognise the SNI name should not continue and should fail with a fatal unrecognized_name (112) alert"
      - quote: "Implementations SHOULD support TLS 1.3 [ RFC8446 ] and, if implemented, MUST prefer to negotiate TLS 1.3 over earlier versions of TLS"
        supports: "Implementations should support TLS 1.3 and, if implemented, must prefer it"
      - quote: "Implementations MUST support TLS 1.2"
        supports: "Current guidance: implementations must support TLS 1.2"
      - quote: "encryption keys MUST be changed regularly, e.g., once every week, so as not to negate the benefits of forward secrecy"
        supports: "Self-encrypted tickets require distributing and rotating ticket keys, and stale ticket keys undermine forward secrecy"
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
        supports: "Only safe HTTP methods may be sent in early data"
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
  - id: openssl-verify-options
    title: "openssl-verification-options (OpenSSL master documentation)"
    url: https://docs.openssl.org/master/man1/openssl-verification-options/
    org: OpenSSL Project
    accessed: 2026-11-30
    section: "Certification Path Building; Verification Options (-verify_hostname)"
    kind: official-docs
  - id: openssl-verify-errors
    title: "X509_STORE_CTX_get_error (OpenSSL master documentation)"
    url: https://docs.openssl.org/master/man3/X509_STORE_CTX_get_error/
    org: OpenSSL Project
    accessed: 2026-11-30
    section: "ERROR CODES"
    kind: official-docs
  - id: openssl-x509-vfy-h
    title: "OpenSSL source: include/openssl/x509_vfy.h.in (numeric X509_V_ERR_* codes)"
    url: https://raw.githubusercontent.com/openssl/openssl/master/include/openssl/x509_vfy.h.in
    org: OpenSSL Project
    accessed: 2026-11-30
    kind: other
  - id: openssl-s-client-src
    title: "OpenSSL source: apps/s_client.c (connection summary output)"
    url: https://raw.githubusercontent.com/openssl/openssl/master/apps/s_client.c
    org: OpenSSL Project
    accessed: 2026-11-30
    section: "print_stuff()"
    kind: other
  - id: openssl-s-cb-src
    title: "OpenSSL source: apps/lib/s_cb.c (verify callback output)"
    url: https://raw.githubusercontent.com/openssl/openssl/master/apps/lib/s_cb.c
    org: OpenSSL Project
    accessed: 2026-11-30
    section: "verify_callback(); print_verify_detail()"
    kind: other
  - id: openssl-err-reasons
    title: "OpenSSL 3.5 source: crypto/err/openssl.txt (error reason strings)"
    url: https://raw.githubusercontent.com/openssl/openssl/openssl-3.5/crypto/err/openssl.txt
    org: OpenSSL Project
    accessed: 2026-11-30
    section: "SSL_R_* reasons"
    kind: other
  - id: openssl-30-ssl-err
    title: "OpenSSL 3.0 source: ssl/ssl_err.c (error reason strings)"
    url: https://raw.githubusercontent.com/openssl/openssl/openssl-3.0/ssl/ssl_err.c
    org: OpenSSL Project
    accessed: 2026-11-30
    kind: other
  - id: openssl-rec-layer-src
    title: "OpenSSL source: ssl/record/rec_layer_s3.c (received-alert error data)"
    url: https://raw.githubusercontent.com/openssl/openssl/master/ssl/record/rec_layer_s3.c
    org: OpenSSL Project
    accessed: 2026-11-30
    kind: other
  - id: node-tls
    title: "Node.js documentation: TLS (SSL)"
    url: https://nodejs.org/api/tls.html
    org: OpenJS Foundation
    accessed: 2026-11-30
    section: "X509 certificate error codes; Session resumption; tls.connect(options); tls.DEFAULT_MIN_VERSION"
    kind: official-docs
    anchors:
      - quote: "Default: 'TLSv1.2' , unless changed using CLI options."
        supports: "Node default minimum TLS version is 1.2"
      - quote: "verified against the list of supplied CAs. An 'error' event is emitted if verification fails; err.code contains the OpenSSL error code. Default: true"
        supports: "tls.connect rejectUnauthorized default true; on failure the error event carries err.code"
      - quote: "unable to verify the first certificate"
        supports: "Verify error code UNABLE_TO_VERIFY_LEAF_SIGNATURE means the first certificate could not be verified"
      - quote: "An 'error' event is emitted if verification fails; err.code contains the OpenSSL error code. Default: true"
        supports: "rejectUnauthorized defaults to true; on failure the error event carries the OpenSSL verification code in err.code"
  - id: node-cli
    title: "Node.js documentation: Command-line API"
    url: https://nodejs.org/api/cli.html
    org: OpenJS Foundation
    accessed: 2026-11-30
    section: "NODE_EXTRA_CA_CERTS=file; NODE_TLS_REJECT_UNAUTHORIZED=value; --use-bundled-ca, --use-openssl-ca; --use-system-ca"
    kind: official-docs
    anchors:
      - quote: "Neither the well known nor extra certificates are used when the ca options property is explicitly specified"
        supports: "Passing ca replaces default roots and NODE_EXTRA_CA_CERTS"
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
  - id: curl-errors
    title: "libcurl error codes"
    url: https://curl.se/libcurl/c/libcurl-errors.html
    org: curl project
    accessed: 2026-11-30
    section: "CURLE_SSL_CONNECT_ERROR (35); CURLE_PEER_FAILED_VERIFICATION (60)"
    kind: official-docs
  - id: curl-openssl-src
    title: "curl source: lib/vtls/openssl.c (OpenSSL backend messages)"
    url: https://raw.githubusercontent.com/curl/curl/master/lib/vtls/openssl.c
    org: curl project
    accessed: 2026-11-30
    kind: other
  - id: aws-alb-target-groups
    title: "Target groups for your Application Load Balancers"
    url: https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-target-groups.html
    org: Amazon Web Services
    accessed: 2026-11-30
    section: "Routing configuration"
    kind: official-docs
    anchors:
      - quote: "The load balancer does not validate these certificates"
        supports: "ALB does not validate target certificates on re-encrypt"
---

## Why it matters

TLS turns a reliable byte stream ([TCP](topic:tcp)) into a channel where the server is authenticated, the data is confidential and tampering is detected [@rfc8446]. It explains a specific family of production problems: a Node client failing with `UNABLE_TO_VERIFY_LEAF_SIGNATURE` while the browser is happy, an extra round trip of latency on every new connection, a load balancer serving the wrong certificate, an integration that breaks the day a partner disables TLS 1.0, and an "HTTPS" backend hop that authenticates nobody.

## The 80/20

- TLS gives server authentication, confidentiality and tamper detection, but "endpoint" means wherever TLS is terminated, often a load balancer rather than your process [@rfc8446].
- A TLS 1.3 full handshake costs one round trip, TLS 1.2 two; add one for TCP. Resumption in TLS 1.3 saves bytes and signature CPU, not a round trip [@rfc8446] [@rfc5246].
- Certificate failures are detected by the client, against that client's own trust store, and the server has to send its intermediates after its own certificate, because the client cannot be assumed to hold them (inference: RFC 8446 specifies the order of the chain, not that intermediates must be sent) [@rfc8446] [@rfc5280].
- SNI picks the certificate and ALPN picks the protocol; a missing or wrong SNI usually shows up as a name mismatch [@rfc6066] [@rfc7301].
- 0-RTT data can be replayed, so send only replay-safe requests with it [@rfc8446] [@rfc8470].

Defer: cipher-suite cryptography, the key schedule, and TLS 1.2 handshake variants.

## How it works

### What TLS guarantees and what stays visible

| Property [@rfc8446] | Meaning | Mechanism |
|---|---|---|
| Server authentication | The peer holds the private key of a certificate you trust for this name. Client authentication is optional ([mTLS](topic:mtls)). | Certificate chain + signature over the handshake |
| Confidentiality | Only the endpoints can read application data | AEAD record encryption, keys from an ephemeral key exchange |
| Integrity | Modification in transit is detected | The same AEAD authenticates every record |

These hold against an attacker who fully controls the network [@rfc8446]. "Endpoint" means wherever TLS is terminated, which is often a load balancer rather than your process.

An on-path observer still sees:

- **IP addresses and ports.** TLS protects only the stream it is carried on.
- **The server name.** The ClientHello is cleartext and carries the SNI hostname and the ALPN list. TLS 1.3 encrypts the server certificate, which leaves SNI as the most sensitive plaintext field [@rfc9849].
- **Sizes and timing.** TLS does not hide lengths; record padding is optional, and traffic analysis on length and timing is a documented weakness [@rfc8446].
- **The DNS lookup** before the connection, unless DNS is encrypted too [@rfc9849].

Encrypted Client Hello (ECH), published as RFC 9849 in March 2026, encrypts the real ClientHello under a key the provider publishes (typically in DNS) and exposes only the provider's public name. It hides which site behind a shared provider you reach, not that you reached the provider [@rfc9849].

### Two layers: handshake and records

A handshake protocol negotiates parameters, authenticates and derives keys; a record protocol uses those keys to protect traffic. Records hold at most 2^14 bytes of plaintext and are typed: handshake, application data, alert, or the legacy change_cipher_spec [@rfc8446]. A handshake failure therefore reaches you as an *alert* record, not as an HTTP error.

### The TLS 1.3 full handshake

```
Client                                                    Server
  |                                                         |
  |-- ClientHello --------------------------------------->  |  flight 1
  |     supported_versions, cipher suites, key_share,       |  cleartext
  |     signature_algorithms, server_name (SNI), ALPN list  |
  |                                                         |
  |  <--------------------------------------- ServerHello --|  flight 2
  |                     selected version, key_share         |  cleartext
  |  <----------------------------- {EncryptedExtensions} --|  encrypted
  |                     selected ALPN protocol              |  from here
  |  <------------------------------------- {Certificate} --|
  |  <------------------------------- {CertificateVerify} --|
  |  <---------------------------------------- {Finished} --|
  |                                                         |
  |-- {Finished} ---------------------------------------->  |  flight 3
  |-- [Application Data: the HTTP request] -------------->  |  (same)
  |                                                         |
  |  <------------------------------ [NewSessionTicket] ----|  later
  |  <================ [Application Data] ================> |

  {} handshake keys      [] application keys
```

What each flight does [@rfc8446]:

1. **ClientHello.** The client offers versions, cipher suites and signature algorithms, and guesses the key-exchange group by including an ephemeral (EC)DHE public value in `key_share`. Sending the share up front is what saves a round trip relative to TLS 1.2.
2. **ServerHello** picks version and suite and returns the server's share. Both sides now derive handshake keys, so everything after it is encrypted. **EncryptedExtensions** carries answers not needed for key derivation, such as the ALPN choice. **Certificate** carries the chain. **CertificateVerify** is a signature over the whole handshake transcript with the certificate's private key: proof that the server holds the key, not just a copy of a public certificate. **Finished** is a MAC over the transcript that confirms the keys and that the negotiation was not altered.
3. **Client Finished**, followed immediately by application data. The server may later send **NewSessionTicket** for resumption.

Two things that confuse packet captures: TLS 1.3 records carry the legacy version `0x0303` (TLS 1.2) because the real version is negotiated in `supported_versions`, and endpoints may send a dummy ChangeCipherSpec so the exchange resembles TLS 1.2 resumption to middleboxes [@rfc8446].

If the server accepts none of the groups the client sent a share for, it answers with HelloRetryRequest and the client sends a second ClientHello: one extra round trip [@rfc8446].

### Round-trip cost, resumption and 0-RTT

Round trips before the client can send its first request byte, read off the handshake figures in the two specifications [@rfc8446] [@rfc5246]. Add one for the TCP handshake.

| Handshake | TLS round trips | Skipped |
|---|---|---|
| TLS 1.2 full | 2 | - |
| TLS 1.2 resumed | 1 | key exchange, certificate |
| TLS 1.3 full | 1 | - |
| TLS 1.3 with HelloRetryRequest | 2 | - |
| TLS 1.3 resumed (PSK) | 1 | Certificate, CertificateVerify |
| TLS 1.3 resumed with 0-RTT | 0 | request travels with the ClientHello |

At 80 ms round-trip time a new TLS 1.3 connection costs about 160 ms before the request leaves (TCP + TLS); TLS 1.2 about 240 ms. This is why connection reuse matters ([HTTP](topic:http)) and one of the costs [QUIC](topic:quic) attacks.

**Resumption.** After a handshake the server sends a NewSessionTicket identifying a pre-shared key (PSK) derived from that connection. Next time the client offers the ticket in `pre_shared_key`; if the server accepts, the PSK authenticates it and no certificate is sent [@rfc8446]. In TLS 1.3 this saves bytes and signature CPU, not a round trip.

- A server-issued ticket lifetime may be at most 7 days, and clients must not cache a ticket longer than 7 days [@rfc8446].
- A ticket is either a database key or self-encrypted state [@rfc8446]. Behind a load balancer, resumption works only if every node can look up or decrypt tickets issued by the others; ticket-encryption keys must be rotated [@rfc9325].
- A fresh (EC)DHE exchange alongside the PSK keeps forward secrecy; PSK-only gives it up [@rfc8446].
- A client must not resume under an SNI the original certificate does not cover [@rfc8446].

**0-RTT (early data).** With a PSK the client may put application data in its first flight, encrypted under a key derived from the PSK alone. That data is weaker in two ways [@rfc8446]:

1. It is not forward secret.
2. It can be **replayed**. Ordinary data depends on the server's random value; early data does not, so a captured first flight can be sent again. Each server instance must accept a given 0-RTT handshake at most once, which without shared state still permits one replay per instance.

Clients must send only early data that is safe to replay [@rfc8446] [@rfc8470]. For HTTP: safe methods only; an intermediary that forwards a request received as early data adds `Early-Data: 1`; an origin unwilling to take the risk answers `425 Too Early` and the client retries [@rfc8470].

### Certificate validation, from the client's side

The Certificate message holds the server's own certificate first, then the certificates that chain it upward. The root (trust anchor) may be omitted because the client must already have it [@rfc8446]. Hence **the server must send its intermediates**: trust stores hold roots, and a client given only the leaf has nothing to connect it to one.

The client then checks [@rfc5280]:

1. **A path exists** to a trust anchor in *this client's* store: each certificate's issuer is the next one's subject and each signature verifies with the issuer's key.
2. **Every certificate is inside its validity period** now. A wrong client clock fails here.
3. **Issuers may issue**: a key can verify certificate signatures only if its certificate asserts the basic-constraints `cA` flag.
4. **Not revoked.** Enforcement varies; see [Certificates and PKI](topic:certificates-pki).
5. **The name matches** [@rfc9525]. The intended hostname is compared with the subjectAltName `dNSName` entries; the Common Name is not used. A wildcard is valid only as the whole left-most label and matches exactly one label: `*.example.com` covers `api.example.com`, not `example.com` or `a.b.example.com`. Connecting by IP needs an `iPAddress` SAN.
6. **The server holds the key** (CertificateVerify).

"Trusted" is relative to a store, and stores differ per client. Node.js by default uses a snapshot of Mozilla's CA list bundled with the release, not the operating system's store. `NODE_EXTRA_CA_CERTS` adds certificates at process start, `--use-system-ca` adds the system store, and an explicit `ca` option replaces the defaults for that connection [@node-cli]. `curl` succeeding on a host therefore proves nothing about Node on the same host when a private CA is involved.

### SNI: which certificate to serve

One address serves many hostnames, and the server must choose a certificate before any HTTP `Host` header exists. The `server_name` extension in the ClientHello carries the hostname for this purpose [@rfc6066]. It is how a load balancer or CDN picks among the certificates on a listener, and, being cleartext, how a TCP-level proxy can route by hostname without decrypting.

- IP literals are not permitted in SNI [@rfc6066]. A client that connects to an IP sends none and receives whatever default certificate is configured, usually a name mismatch.
- A server that does not recognise the name should not continue the handshake; it should instead fail with a fatal `unrecognized_name` alert [@rfc9325].
- HTTP/2 implementations must support SNI, and clients must send `server_name` when the server is identified by a domain name, unless another mechanism indicates the target host [@rfc9113].

### ALPN: which protocol to speak

Port 443 carries more than one protocol. The client lists the protocols it supports in the ClientHello in preference order and the server selects one, with no extra round trip [@rfc7301]; in TLS 1.3 the answer travels in EncryptedExtensions [@rfc8446]. `h2` is HTTP/2 over TLS [@rfc9113]; `http/1.1` is HTTP/1.1 [@rfc7301]. With no overlap the server must send the fatal `no_application_protocol` alert [@rfc7301].

ALPN is a property of one connection [@rfc7301]. Behind a TLS-terminating load balancer the client-to-LB hop can be `h2` while LB-to-backend is HTTP/1.1. Details: [HTTP versions](topic:http-versions).

### Where TLS terminates

The client's "end-to-end" ends at whichever device holds the private key:

```
terminate at edge   client ==TLS==> LB ---plaintext---> app
re-encrypt          client ==TLS==> LB ==TLS (new)===> app
passthrough         client ==========TLS (one session)=========> app
                             (LB forwards TCP, sees only SNI)
```

Each `==TLS==>` is an independent session with its own certificate check, version, ALPN and resumption state. Whether the second session authenticates the backend depends on the proxy: an AWS Application Load Balancer encrypts to HTTPS targets but does not validate their certificates, so self-signed or expired ones are accepted [@aws-alb-target-groups].

## Practical examples

### Inspect a server with s_client

```
openssl s_client -connect example.com:443 \
  -servername example.com </dev/null
```

`-servername` sets the SNI. Current OpenSSL derives it from `-connect` when that is a DNS name; set it explicitly when connecting to an IP or another name. End of input closes the connection, so `</dev/null` stops it waiting on the terminal [@openssl-s-client].

Output shape, abridged, as printed by OpenSSL 3.6 (labels confirmed in the source [@openssl-s-client-src] [@openssl-s-cb-src]; placeholders in angle brackets):

```
depth=2 <root subject>              <- verify callback (stderr): one
verify return:1                        pair per certificate in the
depth=1 <intermediate subject>         path, root first
verify return:1
depth=0 <leaf subject>
verify return:1
CONNECTED(00000005)
---
Certificate chain                   <- exactly what the server SENT
 0 s:<leaf subject>                    s: subject, i: issuer
   i:<intermediate subject>
   v:NotBefore: <date>; NotAfter: <date>
 1 s:<intermediate subject>         <- no entry 1 = no intermediate sent
   i:<root subject>                    each i: should equal the next s:
   v:NotBefore: <date>; NotAfter: <date>
---
Server certificate
-----BEGIN CERTIFICATE-----
...
---
SSL handshake has read <n> bytes and written <m> bytes
Verification: OK                    <- or "Verification error: <reason>"
---
New, TLSv1.3, Cipher is <suite>     <- "Reused," when resumption worked
...
ALPN protocol: h2                   <- or "No ALPN negotiated"
...
    Verify return code: 0 (ok)
```

"Certificate chain" lists only what the server sent, in the order sent; it is not the verified path [@openssl-s-client].

`s_client` is a test tool: it **continues after verification errors** and completes the handshake with an untrusted chain. Read the `Verification` line, or add `-verify_return_error` to abort instead [@openssl-s-client]. Against a test host that omits its intermediate, OpenSSL 3.6.3 printed:

```
depth=0 <leaf subject>
verify error:num=20:unable to get local issuer certificate
verify return:1
depth=0 <leaf subject>
verify error:num=21:unable to verify the first certificate
verify return:1
...
Certificate chain
 0 s:<leaf subject>
   i:<intermediate subject>
---
...
Verification error: unable to verify the first certificate
```

### Useful variations

```
# Check the name too (it is a separate verification option)
openssl s_client -connect example.com:443 -servername example.com \
  -verify_hostname example.com </dev/null

# Which HTTP version does the server pick?
openssl s_client -connect example.com:443 -alpn h2,http/1.1 </dev/null

# Is a specific TLS version accepted?
openssl s_client -connect example.com:443 -tls1_2 </dev/null
openssl s_client -connect example.com:443 -tls1_3 </dev/null

# Resumption: the second run should print "Reused, TLSv1.3, ..."
printf 'GET / HTTP/1.1\r\nHost: %s\r\nConnection: close\r\n\r\n' \
  example.com |
  openssl s_client -connect example.com:443 -ign_eof -sess_out sess.pem
openssl s_client -connect example.com:443 -sess_in sess.pem </dev/null
```

Options as documented in [@openssl-s-client] and [@openssl-verify-options]. The resumption test sends a real request with `-ign_eof` because a non-interactive `s_client` can otherwise close before the TLS 1.3 ticket arrives [@openssl-s-client].

### Measure the handshake with curl

```
curl -so /dev/null https://example.com/ -w \
'dns=%{time_namelookup} tcp=%{time_connect} tls=%{time_appconnect}
 ttfb=%{time_starttransfer} http=%{http_version}
 verify=%{ssl_verify_result}\n'
```

All times are seconds from the start: `time_connect` is when TCP connect completed, `time_appconnect` when the TLS handshake completed, so the handshake cost is the difference. `ssl_verify_result` is 0 on success [@curl-manpage].

### Test one backend behind a name

```
curl -v --resolve example.com:443:203.0.113.10 https://example.com/
```

`--resolve` supplies the address for the name, like an `/etc/hosts` entry, so the URL host, and with it the SNI and the verified name, stays `example.com`. `--connect-to` redirects host:port pairs and is documented as not affecting SNI or certificate verification [@curl-manpage]. `curl -k https://203.0.113.10/` tests something else: an IP cannot be sent as SNI and `-k` skips verification.

In `curl -v` output from an OpenSSL-backed build, find the line starting `SSL connection using` (version and cipher), the `Server certificate:` block (`subject:`, `start date:`, `expire date:`, `issuer:`) and a `subjectAltName:` line naming the entry that matched [@curl-openssl-src]. Wording varies with curl version and TLS backend.

### See what Node sees

```js
const tls = require('node:tls');
const host = 'example.com';
const s = tls.connect(
  { host, port: 443, servername: host,
    ALPNProtocols: ['h2', 'http/1.1'] },
  () => {
    console.log(s.getProtocol(), s.alpnProtocol, s.authorized);
    console.log(s.getPeerCertificate().subjectaltname);
    s.end();
  });
s.on('error', (e) => console.error(e.code, e.message));
```

`rejectUnauthorized` defaults to `true`; on failure the `error` event carries the OpenSSL verification code in `err.code` [@node-tls].

## Failure modes

Certificate failures are detected by the **client**. Node codes are from [@node-tls] and [@node-errors], OpenSSL strings from [@openssl-verify-errors], numbers from [@openssl-x509-vfy-h]. curl with the OpenSSL backend exits 60 with `SSL certificate problem: <OpenSSL string>` [@curl-errors] [@curl-openssl-src].

| Node `err.code` | OpenSSL string (num) | Usual cause | Confirm |
|---|---|---|---|
| `UNABLE_TO_VERIFY_LEAF_SIGNATURE` | unable to verify the first certificate (21) | Server sent only the leaf (inference: the Node page defines only the code) | Chain has a single entry `0` |
| `UNABLE_TO_GET_ISSUER_CERT_LOCALLY` | unable to get local issuer certificate (20) | Issuer of a sent certificate not found: gap in the chain, or root absent from this client's store | Compare last `i:` with the store; retry with `-CAfile` |
| `SELF_SIGNED_CERT_IN_CHAIN` | self-signed certificate in certificate chain (19) | Chain ends in an untrusted root: private CA or TLS-inspecting proxy | Read the top `s:`/`i:` |
| `DEPTH_ZERO_SELF_SIGNED_CERT` | self-signed certificate (18) | Leaf is self-signed | `0 s:` equals `i:` |
| `CERT_HAS_EXPIRED` | certificate has expired (10) | Leaf or intermediate past NotAfter, or client clock ahead | `v:` lines; client `date` |
| `CERT_NOT_YET_VALID` | certificate is not yet valid or the system clock is incorrect | Client clock behind | Same |
| `ERR_TLS_CERT_ALTNAME_INVALID` | hostname mismatch (62) | Name not in SAN: default certificate served (missing or wrong SNI), wildcard depth, connecting by IP | `-verify_hostname`; correct `-servername` |

`ERR_TLS_CERT_ALTNAME_INVALID` comes from Node's own hostname check [@node-errors]; curl's equivalent is `SSL: no alternative certificate subject name matches target hostname '<name>'` [@curl-openssl-src] (older builds print `host name`).

Negotiation failures arrive as **alerts** from the peer. An alert names a category, not the offending parameter, and sending one is only a SHOULD, so some peers simply close [@rfc8446].

| Alert (code) | Meaning | Typical situation |
|---|---|---|
| `handshake_failure` (40) | No acceptable set of security parameters | No shared cipher suite, group or signature algorithm |
| `protocol_version` (70) | Version recognised but not supported | Client offers only TLS 1.0/1.1, which must not be negotiated [@rfc8996] |
| `unrecognized_name` (112) | No server for the SNI name | Hostname not configured on the listener |
| `no_application_protocol` (120) | No ALPN overlap | Client offers only protocols the server lacks |
| `unknown_ca` (48), `bad_certificate` (42), `certificate_expired` (45) | The peer rejected *your* certificate | In server logs when a client rejects the server certificate; in mTLS |
| `certificate_required` (116) | Client certificate wanted, none sent | [mTLS](topic:mtls) endpoint |

Meanings: [@rfc8446], [@rfc6066], [@rfc7301]. OpenSSL-based tools print a received alert as an error-queue line with a reason string and `SSL alert number <code>` [@openssl-rec-layer-src]. The reason text changes between releases: alert 40 is `sslv3 alert handshake failure` in 3.0 [@openssl-30-ssl-err] and `ssl/tls alert handshake failure` in 3.5, where alert 70 is `tlsv1 alert protocol version` and alert 112 `tlsv1 unrecognized name` [@openssl-err-reasons]. Search logs for the alert number or the suffix. curl reports these as exit code 35 [@curl-errors]. A failed negotiation in `s_client` (OpenSSL 3.6.3) looks like:

```
<id>:error:0A000410:SSL routines:ssl3_read_bytes:ssl/tls alert
  handshake failure:ssl/record/rec_layer_s3.c:<line>:SSL alert number 40
---
no peer certificate available
...
New, (NONE), Cipher is (NONE)
```

Other shapes:

- **`wrong version number`** [@openssl-err-reasons]. Field experience, not OpenSSL documentation: it usually means the reply was not TLS at all, e.g. `https://` aimed at a plaintext port or an HTTP proxy.
- **`unexpected eof while reading`** [@openssl-err-reasons] or a reset mid-handshake: the peer or a middlebox closed without an alert. Compare from another network path.
- **Slow, not broken.** Handshake near two round trips: TLS 1.2, HelloRetryRequest, or resumption failing across load-balancer nodes.
- **Duplicated side effects** from 0-RTT requests that were replayed [@rfc8446].

## Trade-offs

**Where to terminate.**

| Option | Gains | Costs |
|---|---|---|
| Edge termination, plaintext inside | Central certificate management; HTTP routing, header injection, backend connection reuse | Traffic readable on the internal network; backend must trust forwarded client metadata |
| Re-encrypt to backend | Encryption on every hop, L7 features kept | Two handshakes; backend certificates to manage; authenticates the backend only if the proxy validates it, which an ALB does not [@aws-alb-target-groups] |
| TCP passthrough | Key stays in the app; client certificates reach it | No HTTP routing or inspection; LB can use only SNI; rotation on every instance |

**Minimum version.** TLS 1.0 and 1.1 must not be negotiated [@rfc8996]. Current guidance: implementations must support 1.2, should support 1.3 and, if implemented, must prefer it [@rfc9325]. Go 1.3-only when you can enumerate the clients. Node's default minimum is TLS 1.2 [@node-tls].

**0-RTT.** Saves a round trip on resumed connections for replay-safe requests. Enable it only where something enforces that (safe methods at the edge, `425` handling at the origin) [@rfc8470]; the general advice is to avoid it unless the application protocol defines when it is safe [@rfc9325].

**Resumption state.** Self-encrypted tickets need no shared store but require distributing and rotating ticket keys, and a stolen ticket key undermines forward secrecy [@rfc9325]. A session database allows single-use tickets at the cost of shared state [@rfc8446].

**Fixing trust errors.** `rejectUnauthorized: false` [@node-tls] and `NODE_TLS_REJECT_UNAUTHORIZED=0` [@node-cli] turn off certificate validation, and with it server authentication: the connection is encrypted to whoever answered. The real fixes are a server that sends its intermediates, or the private CA added through `NODE_EXTRA_CA_CERTS` or the `ca` option [@node-cli].

## Troubleshooting

1. **Is it TLS at all?** Run the curl timing line. If `time_connect` never completes, the problem is DNS, routing or a firewall ([TCP](topic:tcp)).
2. **Reproduce with s_client** using the name and port the failing client uses, always with `-servername`, including when you target an IP.
3. **Read the result in order:**
   - No certificate and an alert: negotiation failed. Note the alert number; retry with `-tls1_2`, `-tls1_3`, and `-alpn` if ALPN is suspected.
   - `Certificate chain`: more than entry `0`? Each `i:` equal to the next `s:`? All `v:` ranges current?
   - `Verification:` and `Verify return code`: map the string with the table above.
   - Name: rerun with `-verify_hostname <name>`.
4. **Wrong certificate?** Compare `-servername <name>` with `-noservername`. A different certificate without SNI means the failing client sends no SNI or another name.
5. **Works in curl, fails in Node, or the reverse?** Different trust stores. Use the failing client's: `-CAfile` for s_client, `--cacert` for curl [@curl-manpage], `NODE_EXTRA_CA_CERTS` for Node. Some clients tolerate a missing intermediate: in a local test, macOS system curl 8.7.1 (which uses Apple's trust evaluation) fetched such a host without error while Node 26 and OpenSSL 3.6 rejected it. Fix the server chain regardless.
6. **Intermittent?** Backends or edge nodes with different certificates. Hit each address with `curl --resolve`.
7. **Only slow?** Compare `time_appconnect - time_connect` with the round-trip time, then test resumption with `-sess_out`/`-sess_in`.
8. **Clock.** Check the client's time before concluding a certificate is expired or not yet valid.

## Related topics

- [Certificates and PKI](topic:certificates-pki): certificate contents, issuance with ACME, expiry operations, revocation. Read next.
- [Mutual TLS](topic:mtls): the handshake with CertificateRequest and client certificates.
- [HTTP versions](topic:http-versions): what follows once ALPN selects `h2`, and how HTTP/3 is discovered.
- [QUIC](topic:quic): TLS 1.3 integrated into a UDP transport.
- [TCP](topic:tcp) and [HTTP](topic:http): the layers below and above.

Defer: cipher-suite cryptography, the key schedule, and TLS 1.2 handshake variants (RSA key exchange, renegotiation). They matter for auditing a configuration, not for operating or debugging one.
