---
domain: networking
topic: tls
type: deep-dive
title: TLS 1.3 internals - key schedule, record protection, key update and 0-RTT anti-replay
updated: 2026-12-07
references:
  - id: rfc8446
    title: "RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3"
    url: https://www.rfc-editor.org/rfc/rfc8446
    org: IETF
    author: E. Rescorla
    published: 2018-08
    accessed: 2026-12-07
    section: "2.3, 4.2.10, 4.2.11.1, 4.2.11.2, 4.6.3, 5.2, 5.3, 5.4, 5.5, 7.1, 7.2, 7.3, 8, 8.1, 8.2, 8.3"
    kind: spec
    anchors:
      - quote: "The \"at most once per server instance\" guarantee is a minimum requirement; servers SHOULD limit 0-RTT replays further when feasible."
        supports: "At-most-once per server instance is the minimum; servers should limit replays further"
      - quote: "this limits the number of replays to the number of server instances in the deployment"
        supports: "Per-instance at-most-once bounds replays by the number of instances"
      - quote: "For clients on the Internet, this implies windows on the order of ten seconds"
        supports: "Freshness windows of the order of ten seconds for Internet clients"
      - quote: "freshness checking alone is not sufficient to prevent replays"
        supports: "Freshness check alone does not stop replays"
      - quote: "they SHOULD reject 0-RTT as long as any portion of their recording window overlaps the startup time"
        supports: "Freshly started servers should reject 0-RTT while the recording window overlaps startup"
      - quote: "A 64-bit sequence number is maintained separately for reading and writing records."
        supports: "Per-direction 64-bit record sequence number"
      - quote: "The padded sequence number is XORed with either the static client_write_iv or server_write_iv"
        supports: "Per-record nonce construction"
      - quote: "up to 2^24.5 full-size records (about 24 million) may be encrypted on a given connection"
        supports: "AES-GCM record limit per key before key update"
      - quote: "Implementations SHOULD do a key update as described in Section 4.6.3"
        supports: "Key update should happen before reaching the usage limits"
      - quote: "application_traffic_secret_N+1 ="
        supports: "Next-generation traffic secret is derived from the previous one"
      - quote: "Both sender and receiver MUST encrypt their KeyUpdate messages with the old keys."
        supports: "KeyUpdate is protected with the old keys"
      - quote: "the full encoded TLSInnerPlaintext MUST NOT exceed 2^14 + 1 octets"
        supports: "Padding does not raise the record size limit"
      - quote: "Because ticket lifetimes are restricted to a week, 32 bits is enough"
        supports: "Ticket lifetime is limited to a week; obfuscated age is 32 bits in ms"
      - quote: "The different labels prevent the substitution of one type of PSK for the other."
        supports: "Separate binder labels for external and resumption PSKs"
      - quote: "Once all the values which are to be derived from a given secret have been computed, that secret SHOULD be erased."
        supports: "Secrets should be erased after use"
      - quote: "The PSK used to encrypt the early data MUST be the first PSK listed"
        supports: "Early data uses the first PSK in the extension"
      - quote: "0-RTT is rejected, though the 1-RTT handshake can be allowed to complete"
        supports: "A failed ticket-age check rejects 0-RTT; the 1-RTT handshake may still complete"
      - quote: "If a TLS implementation would need to wrap a sequence number, it MUST either rekey"
        supports: "An implementation that would wrap a sequence number must rekey or terminate"
      - quote: "both sides MUST enforce that a KeyUpdate with the old key is received before accepting any messages"
        supports: "A receiver must see the KeyUpdate under the old key before accepting messages under the new key"
      - quote: "If the validated binder or the ClientHello.random is used as the storage key, then this attack is not possible."
        supports: "Validated binder or ClientHello.random as the replay-store key avoids the multi-PSK attack"
      - quote: "and the corresponding PSKs are deleted upon use, then connections established using PSKs enjoy forward secrecy"
        supports: "Database-key tickets with PSKs deleted on use give PSK connections forward secrecy"
      - quote: "There are cryptographic limits on the amount of plaintext which can be safely encrypted under a given set of keys."
        supports: "The record limits apply to plaintext encrypted under a given set of keys"
      - quote: "An implementation may receive an unencrypted record of type change_cipher_spec consisting of the single byte value 0x01"
        supports: "An unencrypted compatibility change_cipher_spec record may appear during the handshake"
      - quote: "The general pattern for adding a new secret is to use HKDF-Extract with the Salt being the current secret state"
        supports: "Each new input secret is added with HKDF-Extract using the current secret state as salt"
---

## Scope

The [TLS guide](topic:tls) covers what the handshake achieves, its round-trip cost, and how to diagnose failures. This deep dive opens the parts it defers: how TLS 1.3 derives keys, how a record is protected, why long-lived connections rekey, and how servers actually defend 0-RTT against replay. It is for engineers who run TLS terminators, operate session-ticket infrastructure or read packet captures. Cipher-suite cryptography and TLS 1.2 variants remain out of scope. Everything below comes from RFC 8446 [@rfc8446], a Standards Track specification, so it describes what TLS 1.3 requires, not what every library does.

## The key schedule

TLS 1.3 chains HKDF-Extract steps. Each new input secret is mixed in with the current secret as salt, and working secrets are pulled out with `Derive-Secret`, which hashes a defined slice of the handshake transcript into the derivation [@rfc8446]. The two input secrets are the PSK and the (EC)DHE shared secret [@rfc8446].

```
 PSK (or zeros) --> Early Secret
                      |-- binder_key                (labels: res/ext binder)
                      |-- client_early_traffic_secret   (0-RTT data)
                      v
 (EC)DHE -----------> Handshake Secret
                      |-- client/server_handshake_traffic_secret
                      v                (ClientHello..ServerHello)
 zeros -------------> Master Secret
                      |-- client/server_application_traffic_secret_0
                      |-- exporter_master_secret   (ClientHello..server Finished)
                      '-- resumption_master_secret (..client Finished)
```

The diagram is simplified: RFC 8446 also runs a `Derive-Secret(., "derived", "")` step on each secret before the next `HKDF-Extract`, and derives an `early_exporter_master_secret` that is left out here [@rfc8446].

Reading it for production behaviour:

- **Different transcripts bind different keys.** Handshake traffic keys cover ClientHello through ServerHello; application keys cover everything through the server Finished; the resumption secret also covers the client Finished [@rfc8446]. Inference: a tampered negotiation therefore yields different keys, which is consistent with the Finished MAC in the guide failing.
- **A missing secret is replaced by zeros, not skipped.** Without a PSK the Early Secret is still computed from zeros [@rfc8446]. Inference: the schedule has the same shape with or without a PSK.
- **Resumption and external PSKs cannot be swapped.** The binder key uses the label "res binder" for resumption PSKs and "ext binder" for externally provisioned ones, and the spec says the different labels prevent substituting one type for the other [@rfc8446].
- **Intermediate secrets are discarded.** Once everything derivable from a secret is computed, it SHOULD be erased [@rfc8446]. Inference: this is what makes forward secrecy depend on the ephemeral (EC)DHE value being deleted, not on the certificate key.

Working keys come from a traffic secret with two more expansions: `write_key` (label "key") and `write_iv` (label "iv"), per sender. The secret used depends on record type: client early traffic secret for 0-RTT data, the handshake traffic secret for handshake records, the application traffic secret for application data [@rfc8446].

## Record protection

Every encrypted TLS 1.3 record is AEAD-protected. The outer record of every encrypted record claims type `application_data` (23) and legacy version `0x0303`; the real content type is hidden inside the encrypted body, followed by optional zero padding [@rfc8446]. That is why, in a packet capture of a TLS 1.3 session, every encrypted record after the ServerHello is typed "application data". The exception is an optional, unencrypted `change_cipher_spec` record that implementations send for middlebox compatibility and drop on receipt [@rfc8446].

**Nonce.** Each direction keeps a 64-bit sequence number, starting at zero for the first record under a key. The nonce is the sequence number, left-padded with zeros, XORed with the static write IV [@rfc8446].

**Padding.** A sender may append zero bytes after the content type. The receiver scans from the end for the first non-zero byte, which is the content type. The padded inner plaintext still may not exceed 2^14 + 1 octets, and the spec leaves padding policy out of scope, suggesting application-layer padding where the application has its own [@rfc8446].

**Key usage limits.** The RFC limits how much plaintext can be safely encrypted under a given set of keys, based on an analysis of the AEAD algorithms [@rfc8446]. For AES-GCM, up to 2^24.5 full-size records (about 24 million) may be encrypted on a connection while keeping the stated safety margin; for ChaCha20/Poly1305 the sequence number would wrap before the safety limit is reached. Implementations SHOULD key-update before reaching these limits [@rfc8446]. If an implementation would need to wrap a sequence number, it MUST either rekey or terminate the connection [@rfc8446].

Arithmetic (derivation, not from the RFC): at the maximum plaintext of 2^14 bytes per record, 2^24.5 records is about 2^38.5 bytes, roughly 400 GB of AES-GCM traffic under one set of keys, which is where a key update has to have happened. Only very long-lived bulk-transfer connections come near that.

## KeyUpdate

After the handshake, either side may send a `KeyUpdate` message, after which the sender uses the next key generation, derived from the current traffic secret with the label "traffic upd" [@rfc8446]. Old secrets and keys SHOULD be deleted [@rfc8446].

- `update_requested` obliges the receiver to send its own KeyUpdate before its next application data record; `update_not_requested` does not [@rfc8446].
- Send and receive keys come from independent traffic secrets, so retaining the receive secret does not threaten the forward secrecy of data sent before the sender changed keys [@rfc8446].
- If both sides request at once, each answers and each ends up two generations on [@rfc8446].
- KeyUpdate is sent under the old keys, and a receiver MUST see it before accepting anything under the new key; skipping that check may allow truncation attacks [@rfc8446].

Whether your library sends a KeyUpdate automatically is implementation-specific; the RFC only says implementations should key-update before the usage limits (section 5.5).

## Tickets, binders and the age check

A resumption ticket's `ticket_lifetime` is in seconds, capped at one week; the `obfuscated_ticket_age` the client returns is in milliseconds plus the ticket's `ticket_age_add`, modulo 2^32 [@rfc8446]. The addition stops passive observers correlating connections, unless a ticket is reused [@rfc8446].

The **PSK binder** is an HMAC over the ClientHello up to but excluding the binders list, keyed from the PSK's binder key. It binds the PSK to this exact ClientHello [@rfc8446]. After a HelloRetryRequest the binder covers ClientHello1, the HRR and the truncated ClientHello2 [@rfc8446].

## 0-RTT replay: what servers have to do

The guide states that early data can be replayed. The specification's server-side requirements are more specific [@rfc8446]:

1. **The minimum:** each server instance (machine, thread or any entity in the serving infrastructure) MUST accept a given 0-RTT handshake at most once. This limits replays to the number of instances. Servers SHOULD limit further when feasible [@rfc8446].
2. **TLS cannot fix the second class.** Even idempotent operations can be abused by many replays (timing, resource exhaustion); the spec says this must be handled by the application, and that any application whose clients retry already needs an anti-replay defense [@rfc8446].

Three mechanisms are described, usually combined [@rfc8446]:

| Mechanism | How | Cost |
|---|---|---|
| Single-use tickets (8.1) | Store valid tickets; delete on use; unknown ticket falls back to a full handshake | A session database shared across nodes makes high 0-RTT success rates hard; if tickets are database keys and the PSK is deleted on use, PSK connections also get forward secrecy |
| ClientHello recording (8.2) | Record the random value or validated PSK binder within a time window; reject duplicates | State is bounded by the window; globally consistent storage of ClientHellos is often impractical |
| Freshness checks (8.3) | Compare expected arrival time (ticket creation + estimated RTT + client-reported age) to the server clock | No per-ticket state, but alone it is not sufficient |

Details a reviewer or operator should know:

- **Freshness is a window, not a defence.** For Internet clients the spec suggests windows on the order of ten seconds, and says freshness alone is insufficient because replays inside the window are not detected and could number in the billions in real settings. It is checked only when the ClientHello arrives, while early data can keep streaming afterwards [@rfc8446].
- **Key the replay cache on validated material.** If a ClientHello offers several PSKs and the server prefers the first, an attacker can alter the unverified binder of the other and avoid a duplicate match. Use the validated binder or `ClientHello.random` as the storage key [@rfc8446].
- **Multi-zone deployments.** The strongest design makes one storage zone authoritative per ticket and refuses 0-RTT for it elsewhere. Separate per-zone storage that accepts 0-RTT anywhere limits replays to once per zone. Application duplication remains possible either way [@rfc8446].
- **Restarts.** A freshly started server SHOULD reject 0-RTT while any part of its recording window overlaps the startup time, otherwise it may accept replays sent before the restart [@rfc8446].
- **False positives are allowed.** A Bloom filter may be used, but an apparent replay must lead to rejecting 0-RTT, not aborting the handshake [@rfc8446].
- **Rejecting 0-RTT is a fallback.** After a failed ticket-age check the server rejects 0-RTT, and the 1-RTT handshake can still be allowed to complete [@rfc8446].

Why this matters in an incident: if a load balancer fleet issues self-encrypted tickets and each node keeps its own replay cache, a captured first flight can be replayed once per node, and an application that treats 0-RTT requests as ordinary can run a non-idempotent request more than once. This paragraph is an inference from the per-instance rule above; the HTTP-level `425 Too Early` mechanism is covered in the guide.

## Decisions this informs

- **Enable 0-RTT only where requests are safe to replay**, and only if your terminator documents its anti-replay behaviour. Ask which of the three mechanisms it uses and at what granularity (per node, per zone).
- **Ticket sharing is separate from replay protection.** Self-encrypted tickets resume without consistent storage, but when 0-RTT is allowed they still need consistent storage for anti-replay [@rfc8446].
- **Long-lived streams** (gRPC, database replication, tunnels) are where record limits and KeyUpdate matter; short HTTP connections never approach them.
- **Packet captures:** after the ServerHello every encrypted record has outer type `application_data`, so a capture cannot distinguish encrypted handshake records from data records by the record header; only a compatibility `change_cipher_spec` record looks different [@rfc8446].
