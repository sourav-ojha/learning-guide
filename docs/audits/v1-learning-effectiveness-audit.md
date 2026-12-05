# V1 audit: content quality, research intelligence and learning effectiveness

Audit date: 2026-12-03. Scope: the repository at `main` (commit `dffd000`). This is an audit only; no existing file was changed. The two files under `docs/audits/` are the only additions.

## How to read this report

Every statement carries one of three labels where the difference matters:

- **[V] Verified.** I ran it, counted it, or read the primary text myself in this audit.
- **[A] Agent-reported.** A sub-agent fetched the cited source and compared it with the guide. I did not re-open the source unless a line says so. Their fetch tool sometimes returns a summary rather than the exact text, so treat a quoted passage as unconfirmed.
- **[O] Observation / [H] Hypothesis.** My judgement from reading the material. [H] marks what I could not test.

### What I did, and what I did not

| Done | Not done |
|---|---|
| Read the curriculum (all 48 entries), the content spec, architecture, operations and security docs, `RULES.md`, all four prompts, `sources.yaml`, the candidate selector, the feed fetcher, the validator, all workflows except `validate.yml`, and the frontend page and layout code | Viewed the built site in a browser. I built it and read the templates; I did not click through it. Frontend findings are from code and are lower confidence |
| Read in full or in large part: `troubleshooting-method`, `ebpf-xdp`, `dhcp` notes, `tcp` guide (first third), the Facebook case study (first third), the three research reports and PR #12's description | Read all 97 documents. About 110k words were in scope; I read roughly 10% myself |
| Ran `npm run validate` (0 errors, 18 warnings), `npm test` (34 pass), `npm run build` (98 pages indexed), `scripts/check-references.mjs` (264 URLs, all resolve) and the candidate selector | Executed any GitHub workflow or inspected Actions run history |
| Had three agents check about 120 claims across 15 topics against the cited sources [A] | Fact-checked the other 33 topics, or checked the RFC text behind most `nat`, `tcp` and `latency` claims |
| Searched for learning-science and AI-citation literature (abstract and search-snippet level) | Read the full text of those papers |

Fact-check coverage: `tcp`, `sockets-ports`, `connection-management`, `cloud-load-balancers`, `vpc-fundamentals`, `cloud-firewalls`, `nat`, `kubernetes-networking`, `timeouts-retries`, `latency-performance`, `tcp-congestion-control`, `linux-network-stack`. Most of those are the newer bulk-drafted topics or the AWS ones, which I chose because they carry the most version-sensitive, incident-relevant claims.

---

## 1. Executive summary

**What V1 is.** A well-engineered *reference library* for one domain (networking): 48 topics, 97 documents, one case study, 67 glossary terms, 264 distinct reference URLs. All 48 topics are `draft`; none has been human-reviewed [V]. It is built on a careful pipeline whose security design is stronger than most hobby projects.

**What V1 is not.** It is not yet a *learning system*. Three findings drive that conclusion.

1. **Reading time is not the bottleneck; practice is, and V1 has none.** The body text is roughly 85–110k words [V: 109,907 words including reference metadata], about 6–9 hours at 200–250 wpm. Your budget is about 135 hours over six months (45 min × 180 days). V1 can occupy 5–7% of your time and offers nothing for the rest: no exercises, quizzes, labs, scenario questions or review schedule [V: no guide contains any; no client-side state exists in `site/`]. Understanding without retrieval practice fades; the evidence for this is among the strongest in the learning literature (section 9).
2. **The 80/20 principle is applied inside documents, not across the curriculum.** 40 of 47 guides open with an `## The 80/20` section [V], which is good. But 26 of 48 topics are labelled `essential` or `most-used` and 45 of 48 are `good-to-know` or higher [V], so the curriculum cannot tell you what to skip. There is no "start here" path, no pre-test to skip what you already know, and no ranking against *your* gaps. For an engineer with five years of experience this wastes the most time.
3. **Trust is structural, not semantic.** The validator proves that every citation points at a reference and every reference is cited. It cannot tell whether the source says what the sentence says [V; the project's own docs say so]. My agents' spot-checks found roughly 100 of 120 claims fully supported and about 15 partial, unsupported or internally inconsistent [A]. The failures are not random: inference written as if cited, wrong `section` labels, stale defaults, internal contradictions between documents, and omission of the one operational fact that matters. Zero of 97 documents have had a human review.

**The research pipeline automates upkeep well and discovery poorly.** It never made a discovery that reached the content: 0 of the 64 feed items it has recorded are cited anywhere [V]. With every topic now `draft`, the candidate selector's top 7 candidates are "add an `80/20` heading to the seven oldest guides" and the rest are "write the missing case study" [V]. It has no concept of learning value beyond a static importance label, no reader signal, no contradiction detection and no volatility tracking.

**Honest answer to the final question (section 14):** not yet. As it stands, 30–60 minutes a day for six months would give you a good reference and decent recognition-level understanding of networking, and it would mostly stop there. The route to a confident yes is smaller than you might fear: **stop adding content, add verification, a core path, retrieval practice and guided labs.** Roadmap in section 12.

**Scores** (section 11): 12 dimensions; lowest are learning experience (3), research intelligence (4) and 80/20 effectiveness (4); highest are technical accuracy, source quality and maintainability (7).

---

## 2. Current system architecture

### 2.1 What exists [V]

```
domains/<domain>/   domain.yaml  curriculum.yaml  glossary.yaml
                    topics/<id>/{notes,guide,deep-dive}.md   case-studies/<slug>.md
schemas/            JSON Schema for every metadata file
scripts/            content loader · validator · link checker · candidate selector · feed fetcher · domain scaffold
research/           RULES.md · 4 prompts · sources.yaml · state/*.json · reports/
site/               Astro 7 static site + Pagefind search
.github/workflows/  validate · research (daily/weekly/init) · review-pr · deploy
tests/              34 tests (validator, research scripts, hardening)
```

| Measure | Value |
|---|---|
| Topics / status | 48, all `draft`; 0 `reviewed`; 0 `published` |
| Documents | 97 (47 guides, 48 notes, 1 deep dive (`tcp`), 1 case study) |
| Case studies / glossary terms | 1 / 67 |
| Guide length | average 1,197 words; the 7 oldest guides are 2,950–4,420 words against a 2,200 budget |
| References | 640 entries, 264 distinct URLs; 108 entries (17%) have no `section` |
| Reference kinds | 326 official docs, 280 spec, 21 other, 14 engineering write-ups, 2 papers |
| Validator | 0 errors, 18 warnings (all on the 7 oldest topics) |

### 2.2 The research loop [V, from reading code and workflows]

1. **Schedule** (02:30 and a backstop at 08:30 UTC daily; Sunday weekly review). A gate skips the run if the previous research PR is still open.
2. **`select-candidates.mjs`** ranks work deterministically: `score = importance weight + tier weight + 0.5 × (topics unlocked) − position/100` for undeveloped topics; `complete` and `improve` candidates are scored from missing expected material, validator warnings, thin references and `updated` older than 180 days.
3. **`fetch-sources.mjs`** polls 8 RSS/Atom feeds (Cloudflare, AWS networking, Meta engineering, GitHub engineering, Fly, Tailscale, APNIC, RFC Editor), keeps items on registered hosts that match a keyword list, and keeps a `seen`/`pending` state.
4. **One agent run** (Claude Code, `claude-sonnet-5-5` by default, up to 120 turns) reads `RULES.md`, the content spec and the candidates, picks "one unit of work", opens sources, writes or edits files and a report. It may only edit content and report paths; everything else is read-only on disk.
5. **A second job without an LLM** checks the patch against a path allowlist, applies it to the index, re-validates with automation-only transition rules and opens a PR whose body is the report.
6. **A second agent** (`review-pr.yml`) re-checks claims against cited sources and comments `pass | needs-changes | do-not-merge`. It has web access but no shell and cannot approve or merge.
7. A human merges. Only a human may mark a topic `reviewed`.

### 2.3 What is genuinely good [V]

- Plain files in Git, JSON Schemas, and validator rules that make status truthful (a topic cannot claim `draft` without documents, automation cannot set `reviewed`, ids are permanent).
- Deterministic work is code with tests; judgement is the model (architecture decision D12).
- The writing rules are sound: primary sources first, "a source you could not open is not cited", derivations labelled as derivations, illustrative output labelled illustrative (`docs/content-spec.md` rules 1–10). I saw this followed in the documents I read (e.g. `troubleshooting-method` marks which output is a real capture and which numbers are a derivation).
- Actions pinned by SHA, secrets limited to one environment, LLM job cannot push.
- The reference list is healthy at the transport level: every one of the 264 URLs resolves [V].

---

## 3. Curriculum assessment

### 3.1 Structure [V unless marked]

48 topics in 8 tracks and 4 tiers (foundation 10, practice 20, advanced 15, specialized 3). List order is the learning order, enforced by the validator (a prerequisite must appear earlier). Each topic has objectives, prerequisites, `related`, expected material and (on 10 topics) a `defer:` line. Objectives are specific and testable ("Distinguish refused, timed out, reset and silently dropped"). This is a strong base. It is much better than a bookmark list.

### 3.2 Problems

**C1. Classification does not discriminate.** [V]

| Label | Count |
|---|---|
| importance: essential / most-used | 14 / 12 (54% of topics) |
| importance: good-to-know | 19 |
| importance: rare / specialized | 1 / 2 |
| difficulty: intermediate | 26 (54%) |

If more than half the curriculum is "essential or most-used" and only 3 topics are skippable, the label carries almost no information. The `defer:` line is present on 10 topics only. The 80/20 principle needs a visible tail you can safely ignore.

**C2. Importance is global, not yours.** [O] `importance` is a single value per topic for "the reader" in `docs/content-spec.md`, but value depends on what you run. If you operate EKS, `kubernetes-networking` is daily-use, not `good-to-know`; if you do not, it is deferrable. If you front everything with CloudFront and ALB, `anycast-global-traffic` and `bgp` are background. A learner profile (stack and incident history) would turn `importance` into a per-reader sort.

**C3. Inconsistent classification.** [V] `network-observability` is tier `advanced`, difficulty `intermediate`, importance `good-to-know`, yet flow logs and signals are among the most practical content for a production engineer. `nat` is tier `practice` and track `foundations`. `dhcp` (`good-to-know`, basic) has a 742-word notes file and six references, the same investment as high-value topics. [O] These look like mechanical outputs of the initial curriculum run rather than a deliberate rubric.

**C4. The topic list is large for the stated goal.** [O] 48 topics at ~2,000 words each is textbook scale. Several clusters repeat each other:

| Cluster | Topics | Overlap |
|---|---|---|
| Local network | `ethernet-arp`, `dhcp` | both basic, both `good-to-know`, little production signal for a cloud engineer |
| Kernel/internals | `linux-network-stack`, `ebpf-xdp`, `overlay-networks`, `container-networking` | four topics, three of them `specialized`/`rare`-adjacent; each re-explains encapsulation, conntrack or the packet path |
| Security | `firewalls-segmentation`, `cloud-firewalls`, `zero-trust`, `mtls`, `network-attacks`, `ddos-mitigation` | six topics with overlapping "segmentation vs identity" and "mitigation" material |
| Traffic | `proxies`, `load-balancing`, `cloud-load-balancers`, `service-mesh-gateways`, `cdn`, `anycast-global-traffic` | six topics; idle-timeout alignment alone is explained in several |

The same facts recur across documents. `350 seconds` NAT/NLB idle timeouts and the `55,000` NAT connection limit appear in `nat`, `connection-management`, `cloud-load-balancers` and `cloud-firewalls` [V]. One of them is wrong in two places (finding F3 below), so duplication multiplies errors.

**C5. Critical gaps (for a full-stack/backend/AWS engineer).** [O; the grep results are V]

- *Production incidents.* The curriculum expects 15 case studies; one exists [V]. Only 14 of 640 references are engineering write-ups [V]. The material explains *how things work* from RFCs and vendor docs far better than *how they fail* in practice. This is the biggest gap against your goal ("production systems, failure modes, troubleshooting").
- *Application-to-network interface.* The most common real incident class, intermittent 502 or `ECONNRESET` after idle behind a load balancer, depends on the Node/Java server keep-alive timeout being shorter than the ALB's. Agent finding: `connection-management` does not mention Node's `server.keepAliveTimeout` (default 5 s per the Node docs) [A]. A language-runtime defaults table (Node, Java, Go, Python) for keep-alive, DNS caching, connect/read timeouts would be higher value than another protocol topic.
- *Databases.* No guide covers database connection failover, DNS caching after an RDS/Aurora failover, or a pooler such as PgBouncer/RDS Proxy. My grep for `RDS|Aurora|PgBouncer` matched only substrings of words like "records" [V]. For your stated background this is a conspicuous omission and a better fit than `ebpf-xdp`.
- *Ongoing breadth.* The goals you listed (distributed systems, reliability, databases, architecture decisions, security) are mostly outside networking. One domain cannot deliver "stronger engineer". Only one domain exists [V].

**C6. Merge, split, defer, introduce.** [O, my judgement; none needs new content]

- Merge `ethernet-arp` and `dhcp` into one short "Local network and host configuration" topic.
- Fold `ebpf-xdp` into `linux-network-stack` as a section; fold `overlay-networks` into `container-networking` or `vpn-tunneling`.
- Merge `network-attacks` and `ddos-mitigation`.
- Consider folding `anycast-global-traffic` into `cdn`/`dns-operations`.
- Do not split `tcp`; trim it. Its guide is 3,995 words plus a 3,625-word deep dive.
- Deprioritise (mark `rare`): `bgp` internals beyond the incident story, `realtime-protocols` for non-realtime stacks, `service-mesh-gateways` unless you run a mesh.
- Introduce only: (a) one cross-cutting **timeout map** reference page (client → proxy → ALB → target → NAT/conntrack, with default values), (b) a **language runtime defaults** table, (c) a **database connectivity** section placed in `connection-management` or `dns-operations`. These are sections, not topics (satisfies `RULES.md` section 5).

Merging would take the curriculum from 48 to roughly 40 topics and cut perhaps 10–15k words.

**C7. Prerequisites and order.** [V/O] The validator guarantees internal consistency. Order is plausible. One weakness: ordering is by tier, so `troubleshooting-method` (an essential, high-value topic) comes after about 18 other topics. A diagnostic-first early path would deliver value sooner (section 8).

---

## 4. Content-quality assessment

### 4.1 What the content does well [V/O]

- **Honest epistemics.** Derivations, illustrative output and "I did not verify this" are labelled. `troubleshooting-method` states that its `curl -w` capture is real, shows the arithmetic correctly (I re-derived connect 4.2 ms, TLS 12.5 ms, server 12.1 ms from the cumulative values) and labels the timeout test as macOS-specific.
- **Failure-mode tables with a "confirm" column** in most guides. This is the right unit for production learning.
- **Good fidelity on numbers cited to vendor docs.** Every AWS limit my cloud agent checked in `cloud-load-balancers`, `vpc-fundamentals`, `cloud-firewalls` and `nat` matched the cited page [A].

### 4.2 Findings with evidence

**F1. Run-process language leaks into learning content.** [V] Seven files contain wording about the authoring run: for example `ebpf-xdp/guide.md`: "Specific tools were not verified in this run." and "Illustrative, not captured; syntax is an example … not verified against a source in this run." That is a statement about the writer's workflow, not about the world. It is honest and still useless to a learner, and it signals that parts of the guide are unsupported but left in. Policy should be: either verify and state it, or delete the claim; keep provenance in metadata.

**F2. Hedged "unverified" content is shipped as a draft.** [V] `ebpf-xdp` has four references, no `section` on two, and every failure-mode row cites a single Cilium page. Its "Practical examples" are three commands marked illustrative. This is a plausible overview but nothing you could use to debug a real XDP/CNI problem. It is a `specialized` topic with 1,000 words; the effort would have been better spent on the case studies that do not exist.

**F3. Factual and attribution defects found by the spot-checks** [A unless marked]. A full register is in Appendix A. The most consequential:

| # | Where | Problem |
|---|---|---|
| 1 | `nat/guide.md` ~52, 86, 99; `connection-management` ~119; both notes | NAT gateway "55,000 connections per address" without "to each unique destination (IP, port, protocol)". The worked calculation "27,500 requests/s per address" treats a per-destination ceiling as a global one. The AWS page that states the qualifier (`nat-gateway-basics`) is not cited. |
| 2 | `vpc-fundamentals` ~76, 119; `nat/notes` ~83 | Says NAT gateways are zonal and calls "NAT gateways are regional" a misconception. AWS now documents regional NAT gateways [V: I confirmed the docs page and the November 2025 announcement exist]. The note is stale and the "misconception" is itself the misconception. |
| 3 | `cloud-load-balancers` guide ~78, notes ~82 | Omits that on NLB, TCP keepalives *do* restart the idle timer, while on ALB (408) they do not. The notes put "keepalive stops ALB 408" next to the NLB RST row, inviting the wrong lesson for NLB. |
| 4 | `connection-management` | Missing Node `server.keepAliveTimeout` (5 s default) as the classic cause of ALB 502; states "without `keepAlive: true` each request opens a new connection" although `http.globalAgent` has had keep-alive on since Node 19. |
| 5 | `tcp/guide.md` ~267 | "RFC 9293 notes that many applications simply disable Nagle": the RFC says no such thing. Unsupported. |
| 6 | `tcp/guide.md` ~258, 359 | `TCP_USER_TIMEOUT` presented as covering what keepalive does not; `tcp(7)` says that with `SO_KEEPALIVE` it overrides keepalive timing. The most useful dead-peer fix is half-described. |
| 7 | `kubernetes-networking` guide ~98, notes ~92 | The ndots expansion rule is cited to the Kubernetes DNS page, which shows `ndots:5` in an example but never states the rule. The rule is real; the citation does not support it. No mention of CoreDNS behaviour or NodeLocal DNSCache. |
| 8 | `latency-performance` ~82, notes ~61; `tcp-congestion-control` ~84 | "32-segment response: 2 round trips with IW10 vs 5 with IW3" quotes RFC 6928 whose own table says 33 segments take 3. Contradicts the other guide's slow-start arithmetic. A reader cannot reproduce it. |
| 9 | `timeouts-retries` ~90, notes ~85 | "Three retries at each of five layers = 243×" copies a source's loose wording. Three *retries* is four *attempts* per layer, i.e. 4⁵ = 1,024×; 3⁵ = 243 only counts attempts. The guide's own later example is correct, so the document contradicts itself. |
| 10 | `sockets-ports` frontmatter | RFC 6056 `section` labels are wrong (the real titles are 2.1 "Traditional Ephemeral Port Range", 2.2 "Ephemeral Port Selection", 2.3 "Collision of instance-ids"). Similar wrong labels on RFC 6928, BBR and CUBIC refs. |
| 11 | `sockets-ports` ~103 | "28,232 ports per (src IP, dst IP, dst port)" is cited to RFC 6056, which supports only tuple uniqueness. It is the author's inference presented as cited. |

The pattern matters more than the count:

- *Numbers cited to official docs are reliable.* The pipeline's "open the source, copy the figure" discipline works.
- *Inference sentences presented as cited, wrong section labels, stale defaults and cross-document contradictions are not reliable,* and the validator cannot catch any of them [V: the validator checks only that a citation id resolves].
- *Operationally decisive facts are missing even when everything stated is right* (finding 3, 4). The guides paraphrase documentation faithfully but do not yet encode the "why did this break" knowledge an operator uses.

**F4. Section labels cannot be trusted.** [V] 108 of 640 references (17%) have no `section`, and the agents found fabricated or swapped section titles in at least five references [A]. `RULES.md` says "cite a `section` only if you read that section"; the evidence is that this rule was not enforced. A reader who follows "RFC 6056 §2.3 Port Number Collisions" will find a different title.

**F5. The oldest and most important guides are the longest.** [V] `tcp` (3,995 words), `tls` (4,421), `udp` (3,773), `dns` (3,964), `http` (3,722) lack the `80/20` section and exceed the budget by about 70–100%. They hold the foundations you need most; they are the least aligned with the project's own 80/20 rule. Meanwhile `udp` at ~3,800 words for a protocol with no connection state is a clear density problem. The selector rates these `improve` candidates at 79 and the last daily run improved a different topic (`ip-addressing`) [V].

**F6. Generic-textbook material remains.** [A, O] The TCP state-machine diagram, segment/ACK basics, `UDP` header fields, and the OSI-layer discussion are material a five-year engineer has met; the agents rated them filler. The `80/20` section solves this when present; the seven oldest guides lack it.

**F7. Real examples are scarce.** [V] Six guides contain captured command output (`certificates-pki`, `http`, `load-balancing`, `ip-routing`, `overlay-networks`, `troubleshooting-method`); 21 guides explicitly label output illustrative. Captured output is the most useful kind of example for a learner who wants to *recognise* the thing in their own terminal.

**F8. No reader outcomes.** [V] Objectives exist in `curriculum.yaml` but no document restates them as checks. After reading `tcp` there is no way to find out whether you can "interpret RST, connection refused, connection timed out and connection reset by peer".

### 4.3 Representative topics: verdicts

| Topic | Verdict |
|---|---|
| `troubleshooting-method` | Best example in the repo: dense, honest, actionable. Weakness: 3 references (RFC 9293, RFC 792, curl man page), no AWS reachability tooling beyond a pointer, no worked incident. |
| `nat` | Most incident-ready (symptom → metric → fix). Contains the 55,000 error and the stale regional-NAT claim. |
| `tcp` | Technically strong on numbers (RTO, TIME-WAIT, keepalive values all matched sources [A]); too long; two attribution problems. |
| `connection-management` | Highest practical value, thinnest guide; misses the one fact that explains the commonest 502. |
| `ebpf-xdp` | Overview only; process-language leakage; low value for the audience. |
| `kubernetes-networking` | Accurate on the model, services and policy [A]; weak where incidents happen (DNS ndots, conntrack, NodeLocal DNS). |

---

## 5. Research-pipeline assessment

The question asked: is this intelligent research, or automated article collection and summarisation? **Answer: it is a reliable *content maintenance* loop and a weak *knowledge discovery* loop.** The 12 specific risks follow.

| # | Question | Finding | Evidence |
|---|---|---|---|
| 1 | Discovers missing knowledge, or only what is easy to find? | Only what feeds and the agent's own search surface. Feeds are 8 vendor/standards blogs; the doc admits "feed discovery is shallow". Gap detection is limited to the curriculum's own `planned` entries. | [V] `fetch-sources.mjs`, `sources.yaml`; `docs/architecture.md` risks |
| 2 | Separates useful engineering lessons from tech news? | Keyword match on title/summary (`network`, `outage`, `kubernetes`, `connection` …). Crude: any item mentioning "connection" passes; relevance is then judged by the agent. | [V] keyword list |
| 3 | Compares discoveries with existing content? | Only by agent "search the repository first". No index of existing claims, concepts or cited URLs besides "a document already cites this URL" for feed items. | [V] `RULES.md` section 3, `citedUrls()` |
| 4 | Can it say a topic is adequately covered? | Not mechanically. The only signals are validator warnings, ref count < 3, `updated` older than 180 days, and word count < 600. A well-cited wrong guide scores as healthy. | [V] `select-candidates.mjs` |
| 5 | Improves an existing guide instead of creating one? | Yes in principle (priority 1–2 in `RULES.md`; `improve` candidates). In practice all `improve` candidates are structural. | [V] |
| 6 | Prioritises by learning value? | Static weights: importance (50/36/20/8/8) + tier (20/14/6/0) + 0.5 × unlocks. No learner state, no incident frequency, no quiz-miss signal. | [V] |
| 7 | Identifies contradictory claims? | No. Documented as "not mechanically detected". Finding F3-8 (32 segments) and F3-9 (243×) are internal contradictions it did not catch. | [V] docs; [A] findings |
| 8 | Distinguishes stable from version-dependent knowledge? | No metadata. Content spec rule 9 asks authors to "name the implementation and cite it"; the regional-NAT staleness shows no mechanism re-checks vendor claims. | [V] schema has only `updated` and `accessed` |
| 9 | Prevents unsupported content? | Structural gates only. The reviewer agent is the semantic gate. Unsupported claims reached `main` (F3-5, F3-7, F3-11), so the gate is leaky. | [V]/[A] |
| 10 | Avoids reprocessing sources? | Yes for feeds: `seen` map with 400-day retention and a three-offer `pending` backlog. Tested in `tests/research.test.mjs`. | [V] |
| 11 | Handles inaccessible sources safely? | Policy: a source that cannot be opened is not evidence; record it. Feed failures are skipped and reported. In PR #12, the NIST SP 800-41 claims were left in unverified after the PDF fetch failed; the PR discloses it. | [V] rules; PR #12 |
| 12 | Preserves attribution and traceability? | Frontmatter references with `accessed`, optional `section`; per-run reports list sources opened. But no per-claim anchor and no quote, so traceability stops at "this document, this source". | [V] |

### 5.1 Specific evidence

- **0 of 64 recorded feed items are cited by any document** [V]. The `pending` list is empty. Three daily reports explain why: each time an item was judged less valuable than writing the next planned topic, because until all 48 topics existed there was always a higher-ranked "develop" candidate (`2026-11-30`, `2026-12-01` reports). Discovery was therefore starved by design, and now that every topic is drafted, the selector has nothing left that is not cosmetic.
- **The selector's remaining work queue** [V]: seven `improve` candidates (add `## The 80/20`, trim) followed by `complete` candidates for deep dives and case studies. A daily run that spends its token budget adding a heading is not "intelligent". It is the pipeline reaching the end of the work its scorer can see.
- **`improve` is detected by regex on validator messages.** `select-candidates.mjs` boosts a candidate when its problem text matches `/word budget|recommended section/` [V]. Rewording a warning silently changes prioritisation.
- **Source tiers are advisory.** `trusted_hosts` is read only by the feed fetcher; the validator never checks a reference's host [V]. Among the most-cited hosts, `github.com`, `www.kernel.org`, `www.cisa.gov`, `nvlpubs.nist.gov`, `docs.cilium.io`, `istio.io`, `grpc.io`, `www.wireguard.com`, `developers.cloudflare.com` are not in the registry [V]. That is not necessarily bad (they are primary), but the registry no longer describes reality.
- **Human review is zero.** The `review` field and the `reviewed` status exist and are protected, which is good design, but 97 of 97 documents are unreviewed [V]. At one reviewer and a daily PR cadence this stage is the true throttle.
- **Process incident, shown in the repo.** The 2026-12-02 daily run condensed `ip-addressing` and its report says "Original run: none opened" for sources [V]. The reviewer caught a multicast claim cited to the wrong RFC and a section number "written from memory". The prompt was then hardened (PR #11: "improve runs must re-open sources for rewritten text"). This shows the review loop works. It also shows that a model told "open every source" still skipped it when the task looked like editing, and that the guard is a prompt sentence, not a check.
- **PR #12 bypassed the pipeline.** 39 topics were drafted in one session by 13 writer agents and checked by 6 reviewer agents; `cdn`, `latency-performance` and `network-observability` were unreviewed and some NIST, RFC 5280/1122/8705 and gRPC deadline claims are listed as unverified [V: PR body]. That is 81% of the curriculum arriving in one change that no human can realistically review.

### 5.2 Is "one unit of work a day" the right unit? [O]

For maintenance, yes. For learning value, the unit should be chosen from a *demand* signal: what you found hard, what an incident exposed, what a source revealed that contradicts the guide. Today's inputs are supply-side only.

---

## 6. 80/20 effectiveness assessment

Central question: does the system help you identify and learn the most valuable concepts first?

**What works.**
- A per-guide `## The 80/20` section (3–6 ideas plus `Defer:`), written for 40 of 47 guides, is the right pattern and often well executed (`troubleshooting-method`: four failure signatures plus one command).
- Tight budgets (guide 2,200, notes 700) force selection.
- The `defer:` and "Related topics → defer" convention exists.

**What does not.**
1. *No curriculum-level 80/20.* No page says "these 16 topics, in this order, are the core; the remaining 32 are on demand." The learning order is a topological order of 48, not a value order.
2. *Importance labels do not select.* 54% essential/most-used (C1).
3. *No diagnostic.* An experienced engineer will know sub-parts of `http`, `dns`, `vpc-fundamentals`. The expertise-reversal literature (section 9) says full explanation helps novices and can harm or waste time for experts; without a pre-test you cannot skip.
4. *No effort estimate.* Reading time and lab time are not shown, so you cannot trade value against time.
5. *Too much effort in the tail.* [V] `ebpf-xdp`, `overlay-networks`, `dhcp`, `realtime-protocols`, `network-attacks` each received ~1,000 words and 4–6 references while the highest-value operational material (case studies, runtime defaults, timeout map) does not exist.

### 6.1 A better prioritisation model [H: design proposal, not tested]

Score each topic (or objective) 0–3 on four factors and divide by effort in hours:

```
priority = ( 2×Frequency  +  2×Impact  +  Foundation  +  YourGap ) / EffortHours
```

| Factor | Meaning | Source |
|---|---|---|
| Frequency | How often it explains an incident or decision in *your* stack (backend, AWS, APIs, databases) | profile + incident log |
| Impact | Cost of not knowing: outage length, data loss, security | curriculum rubric |
| Foundation | Number of other topics that depend on it (already computed as `unlocks`) | graph, free |
| YourGap | 3 − your score on a 5-question pretest | pretest |
| EffortHours | Estimated reading + lab + quiz time | metadata |

Everything except `YourGap` can be computed once and stored in `curriculum.yaml`; `YourGap` lives in browser state. The rubric replaces `importance` as the sort key; the existing enum can remain as a coarse tag.

### 6.2 A first-cut core path [H: my judgement for a backend/AWS engineer; validate against your own incidents]

1. `packet-journey` (skim), `ip-addressing` (CIDR and private ranges only), `ip-routing`.
2. `tcp`, `sockets-ports`, `connection-management`, `timeouts-retries`.
3. `dns`, `http`, `tls`.
4. `troubleshooting-method`, `icmp-mtu`.
5. `proxies`, `load-balancing`, `cloud-load-balancers`.
6. `vpc-fundamentals`, `cloud-firewalls`, `nat`.

That is 19 topics, about 37,000 words of guide text including reference metadata (roughly 3 hours to read once) but 20–30 hours if each is paired with a lab and questions. That is the right ratio for a six-month plan. The other 29 topics become "read when an incident or a design decision calls for it".

---

## 7. Learning-experience assessment

Evidence: reading `site/src/pages/**`, `TopicShell.astro`, `global.css`; building the site (98 pages, Pagefind index). I did not browse it [lower confidence].

| Question | Finding |
|---|---|
| What to learn next? | **No.** The curriculum page is a filterable list in learning order. Nothing answers "next". The home page's progress bar counts topics *with material*, not topics *you* have studied [V: `index.astro`]. |
| How topics relate? | Good: prerequisites, "Unlocks", related, case studies and glossary in the sidebar; prev/next in learning order [V]. |
| Quick notes useful for revision? | Partly. Notes are bullet sections ("Core ideas, Key mechanisms, Facts worth remembering, Common misconceptions, Practical implications, Terminology"), average 530 words. Useful as a recap. They are a compressed *guide*, not a recall tool: nothing to test yourself with. |
| Ease of reading guides | Typographically fine in a static site; long reference lists at the top of each file are hidden on the page. The seven oldest guides at 3–4k words are tiring. |
| Core vs optional | Badges for importance/difficulty exist but see C1; no "core path". |
| Fundamentals → advanced | Yes by tier. |
| References for deeper investigation | Good: references are rendered with anchors and `section`, but 17% lack a section and several are wrong. |
| Structured for initial learning *and* revision | Initial learning yes; revision no. |
| State | **None.** No progress, bookmarks, notes, quiz results or review schedule exist; `localStorage` is not used anywhere [V: grep]. Client JS is limited to a 40-line filter and Pagefind. |

### 7.1 What to add, in value order [O, tied to evidence in section 9]

1. **Scenario questions with answers hidden** at the end of each core topic (5–8, tagged to objectives), plus a "due today" page driven by local state.
2. **A "Start here / next up" page** from the core path with time estimates and a resume pointer.
3. **A pre-test (3–5 questions) per core topic** that lets you skip.
4. **Guided labs** (section 8).
5. Lower priority: diagrams beyond ASCII (only where a picture removes ambiguity, e.g. NAT/conntrack, ALB request path); annotations; export to a flashcard format.

Do not build: accounts, sync, a recommendation engine, a custom spaced-repetition algorithm, or gamification.

---

## 8. Practical engineering-value assessment

| Capability you listed | Current coverage | Gap |
|---|---|---|
| Understand production architecture | `proxies`, `load-balancing`, `cloud-load-balancers`, `vpc-fundamentals`, `cdn` give a coherent picture | No end-to-end "what is on the path to my service" worked example |
| Debug performance problems | `latency-performance`, `tcp-congestion-control`, `packet-analysis` | One shared `curl -w` pattern; no worked slow-request investigation |
| Diagnose networking issues | `troubleshooting-method` is strong; per-topic troubleshooting steps | No practice cases to build the skill |
| Diagnose database issues | Nothing on DB connectivity | Missing (C5) |
| Distributed systems | `timeouts-retries` (retry amplification, budgets) | Separate domain needed |
| Architecture decisions | Trade-off sections | No decision records; "Trade-offs" are bullet lists, not scenarios |
| Security implications | `tls`, `mtls`, `firewalls`, `network-attacks`, `zero-trust` | Good coverage; no exercises |
| Incident investigation | One case study (Facebook 2021 BGP/DNS), 1,811 words, well-separated into "documented" vs "interpretation" | 14 expected case studies missing |
| Real migrations | None | None |

**Recommended practical layer** (smallest effective set):

1. **Incident case studies as the primary research output** (target 10–12 over six months, chosen to hit core-path topics): AWS post-event summaries, Cloudflare/GitHub/Fly incident posts, with the existing "documented vs interpretation" template, which is a strength.
2. **Guided labs, 6–8 total**, each ≤ 30 minutes and runnable on a laptop with Docker or a single Linux VM:
   - observe SYN, RST, TIME-WAIT and refused vs timed-out with `nc`, `ss`, `tcpdump`;
   - reproduce a half-open connection and keepalive detection;
   - ephemeral-port exhaustion and fd limits;
   - DNS TTL and negative-cache behaviour with a local resolver;
   - TLS handshake failure matrix with `openssl s_client`;
   - idle-timeout reset behind a proxy (nginx/HAProxy with `proxy_read_timeout`);
   - MTU black hole with a tunnel and `ping -M do`;
   - one AWS lab (security group vs NACL with Reachability Analyzer) only if you want it.
   Each lab ships as a script plus *expected output captured in CI* so the lab doubles as a fact check. Per Kirschner, Sweller and Clark (section 9), give explicit steps: unguided discovery is the wrong format for a learner who lacks the schema.
3. **Troubleshooting scenarios** (10–15): a symptom, a small set of evidence (curl timings, `ss` output, a flow-log line, an ALB access-log line), and a question "what is the next test and why". Interleave layers so you practise discriminating similar-looking failures.

---

## 9. External research findings

Search depth: I read search-result summaries and abstracts, not the full papers. Where a claim sits on a single abstract I say so. For each practice: what, why, whether it applies, how, benefit, complexity.

### 9.1 Practice testing / active recall

- **What.** Retrieving material from memory rather than rereading. Dunlosky et al. (2013, *Psychological Science in the Public Interest* 14(1)) reviewed ten study techniques and rated practice testing and distributed practice highest utility, and rereading and highlighting low [A: summary of the monograph]. Roediger and Karpicke (2006, *Psychological Science* 17(3)): after one week, repeated testing beat restudying even though restudying looked better after five minutes and felt more confident [A: abstract-level].
- **Applies?** Yes, directly. This is the biggest gap in V1.
- **How.** Per-topic scenario questions in frontmatter or `questions.yaml` (stem, answer, explanation, objective id, reference); static reveal UI; local result log.
- **Benefit/complexity.** High / low–medium.
- **Caveat.** Most studies use short verbal material; transfer to troubleshooting skill is plausible but not shown by these papers [H].

### 9.2 Spaced repetition / distributed practice

- **What.** Spreading retrievals over time. Cepeda et al. (2006, *Psychological Bulletin* 132(3)) synthesised 839 assessments from 317 experiments in 184 articles; the abstract says the best inter-study gap grows with the retention interval [A].
- **Applies?** Yes, minimally. Fixed schedule of a few review points is enough; I could not verify claims about newer algorithms (FSRS), so I do not recommend building one now.
- **How.** A "due" page with 3–4 fixed intervals in `localStorage`, plus an export to a flashcard app if you already use one.
- **Benefit/complexity.** High / low.

### 9.3 Worked examples, guidance and expertise reversal

- **What.** Cognitive load theory predicts worked examples help novices; the expertise-reversal effect (Kalyuga et al., 2003; Kalyuga, 2007 review in *Educational Psychology Review*) says the same support can become redundant or harmful as expertise grows [A: search summaries; most classic evidence is on structured tasks such as geometry and mechanics]. Kirschner, Sweller and Clark (2006, *Educational Psychologist* 41(2)) argue minimally guided instruction is less effective than guided instruction; the paper drew published rebuttals [A].
- **Applies?** Partly. It supports (a) pre-tests so experienced readers skip, (b) labs with explicit steps, (c) problem-first guides that fade explanation as the reader shows competence. It does not prove any particular layout; networking troubleshooting is less structured than the cited task types [H].
- **Complexity.** Pre-test: low. Guide restructuring: medium.

### 9.4 Interleaving

- **What.** Mixing problem types instead of blocking. Brunmair and Richter's (2019) meta-analysis of 59 studies found a moderate overall benefit that depends on the material and cautioned about expository text [A].
- **Applies?** Selectively: scenario questions that mix layers ("DNS, TCP, TLS or app?") train discrimination. Do not interleave topics in the *reading* order. Evidence for expository material is weaker.
- **Complexity.** Low once a question bank exists.

### 9.5 Deliberate practice

- **What.** Ericsson, Krampe and Tesch-Römer (1993) framed expertise as the result of prolonged, structured effort with feedback; Macnamara and Maitra (2019) argued the 1993 definition is inconsistent and that its effect is smaller than often claimed [A]. Ericsson and Harwell (2019) replied. Treat it as a design principle (tasks near your edge, immediate feedback), not a promised multiplier [O].
- **Applies?** As design guidance for labs and scenarios.

### 9.6 Troubleshooting pedagogy in operations

- **What.** Google's SRE book, chapter 12, presents troubleshooting as a hypothesis-driven process with stages (problem report, triage, examine, diagnose, test and treat). Google's retrospective credits its team with the "Wheel of Misfortune" role-play exercise; I could not retrieve a description of the exercise [A].
- **Applies?** Yes: `troubleshooting-method` already follows the hypothesis-first structure; the format to add is a scenario with evidence and a "what next" question.
- **Complexity.** Low; scenarios are the cost.

### 9.7 AI-assisted synthesis and source verification

- **What.** Research on attributed LLM answers distinguishes citation *correctness* (does the cited document support the statement) from *faithfulness* (did the document actually shape the answer). Wallat et al. report that up to 57% of citations in RAG outputs are "post-rationalised" [A: from an abstract; dataset-specific]. A separate study reports RAG-enabled systems fabricating 3–13% of citation URLs [A: single preprint abstract]. Both are preprints, so I do not rely on the numbers, only on the direction.
- **Applies?** Yes. It matches what I saw: citations that point at a real, loading page that does not contain the claim (F3-5, F3-7, F3-11), and wrong section labels (F3-10). All 264 URLs exist [V], so the existence check passes while support fails.
- **How.** Make support *checkable by code*: for every numeric, limit, default or "requires" claim, store a short anchor quote (≤15 words) and have a script fetch the cached source and confirm the string is present; use an LLM only for the residue (paraphrase support). Failure to match is either a bad claim or a changed page, and both are what you want to know.
- **Benefit/complexity.** High / medium. Not full proof; a quote can exist and still be misread, so sample human review remains.

### 9.8 Knowledge maintenance

- **What.** Tracking which facts are stable and which depend on a product version.
- **Applies?** Yes; regional NAT (F3-2), Node keep-alive defaults and kernel sysctls show the failure mode.
- **How.** A `volatility: stable | version` and `verify_by` date on each reference; a weekly job re-fetches version-dependent pages, hashes the relevant region, and opens a candidate when it changes. This replaces the current "180 days since `updated`" rule, which measures our edits, not the world's changes.
- **Complexity.** Medium.

### 9.9 Concept dependency graphs

- Already present at topic level (validated DAG). Moving to concept level is expensive. Tag questions and labs with *objective ids* instead; that gives you per-objective mastery for free. Defer a concept graph.

I did not research commercial learning platforms or run any experiment; no claim here about "what Coursera does" is made.

---

## 10. Architecture and maintainability assessment

| Area | Assessment |
|---|---|
| Repository structure | Clean and predictable. One loader module is the only reader of `domains/`. [V] |
| Data schemas | Good (JSON Schema, Ajv). Missing fields that matter: `volatility`, per-claim anchors, estimated effort, per-objective ids for questions. [V] |
| Content templates | Reasonable. The `guide` has 8 sections; the order "Why → 80/20 → How → Examples → Failure → Trade-offs → Troubleshooting → Related" is sound. A problem-first variant is worth considering. [O] |
| Research orchestration | Sound separation (LLM job without push rights; trusted propose job). Single agent run per day. [V] |
| Prompt management | Four prompts with `{{VARS}}` rendered by `sed`. `daily.md` contains a paragraph that is a one-off migration instruction ("When the chosen work is an improve candidate for the 80/20 structure…"), i.e. prompt debt. [V] |
| GitHub Actions | `research.yml` is 277 lines and careful: SHA-pinned actions, environment-scoped token, `chmod` locking, patch allowlist. `validate.yml` I did not read in full. [V] |
| Frontend | Small (≈455 lines of Astro plus CSS). No client framework. Sensible. Missing state. [V] |
| Validation | Strong structure; zero semantic checks; reference hosts and `section` existence unchecked. [V] |
| Error handling | Feed failures are tolerated; research runs fail closed. Silent-stop risks are documented: a skipped run is green, schedules disable after 60 days idle, OAuth token expires after about a year (`docs/operations.md`). No alerting. [V] |
| Secrets and permissions | Good. Open item: unattended use of a subscription OAuth token in CI; the project's own docs say whether this fits the terms "is not spelled out anywhere I could find". That is the owner's call; I flag it as an operating risk. [V] |
| Cost | Zero marginal cost under a subscription; unattended cadence is the risk above. [V] |
| Tests | 34 pass; cover validator, selector and feed logic. No test of site output, no test that guards content quality. [V] |
| Scalability to more domains | Mechanically yes: registry, `new-domain` script, per-domain `sources.yaml`, per-domain branch and gate. **Not** yet in the dimension that matters: one reviewer. Two more domains at the current drafting rate would add ~100 unreviewed topics. |

**Over- or under-built.** [O] The security and isolation work is excellent and probably larger than the threat model of a personal repo needs; several of the 19 commits (for example `05fb420`, `264284d`, `7698725`) and a 65-line security doc are hardening [V]. Content-quality gates received less attention: the single most useful quality control (claim-level verification) is a prompt and a reviewer agent that uses a possibly-summarising fetch tool. I would shift effort from the first to the second.

**Dependencies.** Astro 7, Pagefind, Ajv, `yaml`, `sanitize-html`. Lean. No concern.

**Operating risk to name:** PR gating (D13) means an unreviewed PR stops all further research, silently. With a human review rate near zero, the pipeline can park for weeks without any alert.

---

## 11. Scoring matrix

Scale 1–10; 5 is "works but you would not rely on it". Scores are for V1 as a system for your stated goal, not for the code in isolation.

| Dimension | Score | Evidence and reasoning |
|---|---|---|
| Curriculum quality | **6** | Valid DAG, specific objectives, `defer` on 10 topics, sound tracks [V]. Loses points for non-discriminating importance (54% top two tiers), clusters of overlap, no database/runtime-defaults coverage, only one domain. |
| 80/20 effectiveness | **4** | Per-guide 80/20 sections in 40/47 guides [V]; no core path, no pre-test, no effort estimates, no personalisation; the seven foundation guides lack the section and are 70–100% over budget [V]. |
| Technical accuracy | **7** | ~85% of ~120 checked claims fully supported, including every AWS number checked [A]. About 15 defects, 3–4 operationally significant, 0 human reviews [V]. Range could be 6–8 given the sample was agent-checked. |
| Content quality | **6** | Dense and honest in the best documents (`troubleshooting-method`, `nat`); filler in the oldest; process language leaking into 7 files; hedged "not verified" content in `ebpf-xdp` and others [V]. |
| Practical usefulness | **5** | Failure-mode tables are right; one case study, six guides with captured output, no exercises, missing the language-runtime and database dimensions [V/O]. |
| Research intelligence | **4** | Good deterministic ranking and de-duplication of feeds; no learning-value signal, no gap or contradiction detection, 0/64 feed items used, selector now reduced to cosmetic work [V]. |
| Source quality | **7** | 95% of references are spec or official docs (606 of 640); all 264 URLs resolve; primary-first rules followed [V]. Deductions: wrong `section` labels, 17% without section, tier registry unenforced, 14 engineering write-ups, 1 postmortem. |
| Content validation | **5** | Excellent structural validator and transition rules; independent reviewer agent in the loop; no semantic gate; leaks reached `main`; no human review [V]. |
| Automation reliability | **6** | Well-built and tested in pieces. I did not inspect Actions history, and `docs/operations.md` says the workflows had not been executed on GitHub at setup; five research PRs have since merged [V: git log]. Silent-stop risks unmitigated. |
| Learning experience | **3** | No next-step guidance, no state, no recall, no practice, no path [V]. Strong only for lookup. |
| Frontend usability | **5** | Clean static site, filters, search, prev/next and relationship sidebar [V from code]. Not browsed; no personalisation. |
| Maintainability | **7** | Tidy architecture, schemas, tests, plain files. Docs drift: README reports 6 topics with material and 58 glossary terms, reality is 48 and 67 [V]. Prompt debt, regex coupling between validator text and selector [V]. |

Mean ≈ 5.4. I did not round upward to be encouraging.

---

## 12. Critical gaps

1. **No active recall, no practice** (learning experience, 80/20).
2. **No semantic verification** (trust).
3. **No core path or pre-test** (80/20; most time saved for an experienced reader).
4. **Missing incident and operations knowledge**: 1 of 15 expected case studies; runtime defaults and DB failover absent.
5. **A research loop with no demand signal** that has reached the end of what it can usefully do.
6. **Zero human review** on 97 documents, plus a bulk change (PR #12) that nobody could review fully.
7. **Stale and drifting facts** with no re-verification mechanism.

---

## 13. Prioritised improvement roadmap

Each item: problem, evidence, solution, benefit, complexity, dependencies, acceptance. "New" marks capabilities that do not exist; "Improve" extends something that does.

### P0: critical

**P0-1. Fix the known defects and remove process language** [Improve]
- *Problem.* Wrong or unsupported statements and wrong section labels are in `main`; seven files talk about "this run".
- *Evidence.* Appendix A; F1; F3.
- *Solution.* Fix each item against the primary source (open it in the session), correct `section` labels, rewrite or delete "not verified in this run" sentences, resolve the 32-segment and 243× contradictions, add the regional-NAT, NLB keepalive and Node `keepAliveTimeout` facts with citations.
- *Benefit.* Restores trust on the highest-traffic operational topics.
- *Complexity.* Low (about 2 days).
- *Dependencies.* None.
- *Acceptance.* Every row in Appendix A closed or consciously deferred in the PR; `grep -r "in this run" domains` returns nothing; a second reviewer pass on the changed claims returns `pass`.

**P0-2. Claim anchors and a deterministic support check** [New]
- *Problem.* The validator checks that a citation id resolves, not that the source says the thing.
- *Evidence.* F3 items 5, 7, 10, 11; architecture doc risks; literature in 9.7.
- *Solution.* For each numeric, limit, default and "requires/recommends" claim, record `anchor` (≤15 words copied from the source) in a `claims` block or ledger; a script fetches (or reads a cached copy of) the URL and asserts the anchor is present; failures are errors for new claims and warnings for legacy ones. Add `volatility: stable | version` and `verify_by` to references.
- *Benefit.* Converts "trust the reviewer agent" into a repeatable gate; catches stale pages.
- *Complexity.* Medium.
- *Dependencies.* P0-1 (start with the 12 core topics).
- *Acceptance.* 100% of numeric claims in the core-path topics have anchors that match; CI fails on a deliberately altered anchor; one version-dependent page change is detected in a dry run.

**P0-3. Core path, effort estimates and a reclassified `importance`** [Improve]
- *Problem.* The curriculum cannot say what to learn first or what to skip.
- *Evidence.* C1, C3, section 6.
- *Solution.* Define a 16–19 topic core path from the model in 6.1 (frequency, impact, foundation, effort); store `effort_minutes` per topic; reduce the number of `essential` topics to those on the path; mark the rest `on-demand`. Publish `/networking/start/`.
- *Benefit.* Largest time saving for an experienced engineer.
- *Complexity.* Low.
- *Dependencies.* None; refine after P1-1 data exists.
- *Acceptance.* A page lists the path with time estimates; at most about 12 topics carry `essential`; you can state in one minute what to read first.

### P1: high value

**P1-1. Scenario questions and a local review queue** [New]
- *Problem.* No retrieval practice.
- *Evidence.* Section 9.1, 9.2; no questions exist.
- *Solution.* 5–8 questions per core topic (scenario stem, answer, explanation, objective id, reference id); static page with reveal and self-grade; results in `localStorage`; a "due" view with three or four fixed review gaps; export results as JSON.
- *Benefit.* High; this is the single change most likely to turn reading into retention.
- *Complexity.* Medium (questions are the cost, not code).
- *Dependencies.* P0-3.
- *Acceptance.* 19 core topics × ≥5 questions; every question maps to an objective and cites a source; due queue works offline; you can see which objectives you missed.

**P1-2. Pre-test per core topic** [New]
- *Evidence.* 9.3, expertise reversal.
- *Solution.* First 3 questions double as a pre-test; if you pass, the page offers "skip to Failure modes".
- *Complexity.* Low, reuses P1-1. *Acceptance.* Pass → skip link; fail → full guide.

**P1-3. Incident case studies as the primary research output** [Improve]
- *Problem.* 1 of 15 expected case studies exists; production knowledge is the stated goal.
- *Evidence.* Section 4, 8.
- *Solution.* Direct the research agent's daily unit at one incident per run (AWS post-event summaries, Cloudflare, GitHub, Fly), tied to a core-path topic, using the existing case-study template. Target 10–12.
- *Benefit.* High. *Complexity.* Low (template exists). *Dependencies.* P0-2 for claim anchors on quoted facts.
- *Acceptance.* ≥10 case studies, each linked from at least one core-path topic, each with an "Applying it" section clearly labelled as interpretation.

**P1-4. Rework the candidate selector around demand and staleness** [Improve]
- *Problem.* The selector cannot see value, contradiction or world change; its queue is cosmetic.
- *Evidence.* Section 5.
- *Solution.* Add candidate kinds: `stale-volatile` (from P0-2), `contradiction` (cross-document fact index of numbers on the same entity, e.g. "NAT idle timeout"), `case-study` (from feed incident items matched to core-path topics), `missed-objective` (from quiz results you export). Replace regex coupling to warning text with structured warning codes. Remove the one-off 80/20 paragraph from `daily.md`.
- *Benefit.* Pipeline starts producing improvements you need. *Complexity.* Medium. *Dependencies.* P0-2, P1-1.
- *Acceptance.* Selector output for the current repo lists at least one `stale-volatile` and one `contradiction` candidate (the NAT and 32-segment cases) and no cosmetic ones.

**P1-5. Guided labs** [New]
- *Evidence.* Section 8, 9.3, 9.5.
- *Solution.* 6–8 labs as `labs/<id>/` with `README.md`, a script, and expected output generated and checked in CI.
- *Complexity.* Medium. *Acceptance.* Every lab runs from a clean checkout in ≤30 minutes; CI reproduces the expected output.

**P1-6. Human review of the core path** [Improve]
- *Problem.* 0/97 reviewed.
- *Solution.* You review the 19 core guides against their sources, using the reviewer agent's table as a starting point and the anchors from P0-2; mark them `reviewed`. Time-box: about 30 minutes per topic.
- *Acceptance.* Core path `reviewed`; remaining topics visibly `draft` on the site.

### P2: useful

- **P2-1. Consolidate the curriculum** [Improve]: merges in C6; one timeout-map page and a runtime-defaults table; database-connectivity section. *Acceptance:* ≤ ~42 topics; idle-timeout values appear in one place and the rest link to it.
- **P2-2. Trim the seven oldest guides** to budget with an `80/20` section. *Acceptance:* warnings 18 → 0.
- **P2-3. Enforce reference quality:** check host against `sources.yaml` (warn), require `section` for spec and docs refs, validate that RFC section numbers exist by fetching the RFC index. *Acceptance:* the wrong labels in Appendix A are reported.
- **P2-4. Alerting and docs:** notify when the pipeline stalls (PR open > 7 days, schedule inactive, token expiry); auto-generate README counts. *Acceptance:* README matches `curriculum.yaml` after a build.
- **P2-5. Diversify reviewers:** run the review with a different model or a stricter anchor-only prompt for numeric claims.
- **P2-6. Problem-first guide template** (start from a failure, then mechanism, then fade support) for the three most-used topics as an experiment. *Acceptance:* you prefer it in a side-by-side read.

### P3: future

Spaced-repetition algorithm beyond fixed gaps (I could not verify benchmark claims for newer algorithms); concept-level dependency graph; annotations and notes; interactive diagrams; a second domain; cross-domain scenarios; export to flashcards. None is justified before P0–P1 land.

---

## 14. Recommended target architecture

Keep what works. Add three thin layers; do not add a backend.

```
content (Git)           curriculum + docs + case studies          [exists]
  + claims/anchors      per-claim quote + source + volatility     [new, P0-2]
  + questions           per-topic scenario Qs tagged to objectives [new, P1-1]
  + labs                scripts + CI-captured expected output     [new, P1-5]
verification (CI)       validate · link check · anchor check · lab run   [anchor/lab new]
research loop           maintain: stale-volatile, contradiction            [new kinds]
                        discover: incident → case study
                        demand: missed-objective (from exported quiz log)
site (static)           core path · next-up · quiz · due queue (localStorage)  [new]
learner state           browser only; JSON export/import; no accounts
```

Principles: Git is the source of truth; learner state never leaves the browser; the LLM proposes, code verifies, a human promotes status; no new domain until the first one has a reviewed core path, questions and labs.

---

## 15. Recommended next implementation milestone

**Milestone "V1.1: trust, path, practice" (target: 2–3 weeks, no new topics).**

1. Fix the Appendix A defects and remove process language (P0-1).
2. Define the core path of ~19 topics, add `effort_minutes`, publish `/start/` (P0-3).
3. Add claim anchors for numeric claims in those 19 topics plus the anchor check script (P0-2, scoped to core path).
4. Write 5–8 scenario questions for the first 6 core topics (`tcp`, `sockets-ports`, `connection-management`, `timeouts-retries`, `dns`, `troubleshooting-method`), with a static quiz page and local due queue (P1-1, P1-2).
5. Write two labs: idle-timeout reset behind a proxy and ephemeral-port exhaustion (P1-5).
6. Pause content generation: set `RESEARCH_ENABLED=false` for daily runs until P1-4 lands, or point the daily prompt at one incident case study per run.

Out of scope for the milestone: new topics, a second domain, diagrams, annotations, spaced-repetition tuning.

*Exit test:* you can sit down for 45 minutes, be told what to study, study it, be tested, and be told what to review tomorrow, and you trust the numbers on the page.

---

## 16. The final question

> If I spend 30–60 minutes every day using this learning guide for the next six months, will this system genuinely help me become a stronger engineer, understand important engineering concepts faster, and apply that knowledge in my daily work?

**Not yet. Partly, and with a few specific changes, yes.**

**What works today.** For looking something up or reading one topic carefully, V1 is better than most things I could point you at: primary-source-first, honest about uncertainty, and strongest where it matters most operationally (failure-mode tables, `curl -w` diagnosis, NAT and load-balancer timeouts). Most numbers cited to official documentation checked out. If you read the 19 core topics once, you would come away with a sharper picture of how networking fails in production than you have now.

**What is missing.** Reading is 5–7% of your six-month time budget. The rest would be spent without practice, without retrieval, without labs, without a path, and without any way of knowing which of 48 topics matters for you. With no recall practice you should expect recognition ("I read about that") rather than recall under pressure ("I know which counter to look at"). Three errors in the sampled operational material (NAT per-address limit, regional NAT, Node keep-alive) would have sent you the wrong way in exactly the incidents you want to be good at. And nothing in the system will tell you when it is wrong, because the validator is structural and no human has reviewed any document.

**What must change for a confident yes.** In order: (1) verify and fix the operational facts and make support checkable by code; (2) give yourself a 19-topic core path and a pre-test so you stop reading what you know; (3) add scenario questions with a review queue so you retrieve rather than reread; (4) add a handful of guided labs and real incident case studies, which are the substitute for the on-call experience you cannot schedule; (5) point the research loop at maintenance and incidents instead of more topics. None of this requires more documents. Most of it replaces documents with questions, labs and checks.

My confidence in this verdict: high on the structure of the gaps (I read the code and counted), medium on the accuracy estimate (agent-checked sample of 12 topics of 48), low on frontend feel (not browsed).

---

## Appendix A: defect register from the fact-checks

Evidence labels: [A] agent-reported; [V] verified by me. Line numbers are approximate to the commit audited. Fix against the primary source, not against this register.

| ID | Location | Claim in repo | What the source says | Severity |
|---|---|---|---|---|
| D1 | `nat/guide.md` ~52, 86, 99; `nat/notes.md` ~69; `connection-management/guide.md` ~119, notes ~78 | NAT gateway 55,000 connections per address; 27,500 req/s per address worked example | Limit is per unique destination (IP, port, protocol); page `nat-gateway-basics` [A] | High |
| D2 | `vpc-fundamentals/guide.md` ~76, 119; `nat/notes.md` ~83 | NAT gateways are zonal; "regional" is a misconception | Regional NAT gateways now documented [V: docs page and What's New, Nov 2025] | High |
| D3 | `cloud-load-balancers/guide.md` ~78; notes ~82 | Keepalive advice implies it never resets idle timers | NLB: TCP keepalives restart the idle timer; ALB: they do not [A] | High |
| D4 | `connection-management` (missing) | Omits `server.keepAliveTimeout` 5 s default; says no `keepAlive: true` ⇒ new connection every request | Node http docs; `http.globalAgent` keep-alive on since v19 [A] | High |
| D5 | `connection-management/guide.md` ~130 | `IdleTimeoutCount` as the "new connections fail" confirmation | AWS gives it as a way to find idle connections; port exhaustion is `ErrorPortAllocation` [A] | Medium |
| D6 | `tcp/guide.md` ~267 | RFC 9293 "notes that many applications simply disable Nagle" | RFC 9293 §3.7.4 requires a way to disable it and mentions delayed-ACK interactions [A] | Medium |
| D7 | `tcp/guide.md` ~258, 359 | `TCP_USER_TIMEOUT` covers what keepalive does not | `tcp(7)`: with `SO_KEEPALIVE` it overrides keepalive timing [A] | Medium |
| D8 | `kubernetes-networking/guide.md` ~98; notes ~92 | ndots rule cited to the K8s DNS page | Page shows `ndots:5` only; rule is in `resolv.conf(5)` [A] | Medium |
| D9 | `latency-performance/guide.md` ~82; notes ~61; `tcp-congestion-control/guide.md` ~84 | 32 segments: 2 round trips (IW10) vs 5 (IW3) | RFC 6928 own table: 33 segments = 3 RTTs; contradicts cc guide [A] | Medium |
| D10 | `timeouts-retries/guide.md` ~90; notes ~85 | "Three retries × five layers = 243×" | 243 = 3⁵ attempts; three retries = 4 attempts → 4⁵ = 1,024×; guide ~102 correct [A] | Medium |
| D11 | `sockets-ports/guide.md` frontmatter and ~103; notes ~78 | RFC 6056 section titles; "28,232 ports per destination"; connect() binds wildcard | Section titles differ; per-destination pool is inference; `ss` output shows concrete IPs [A] | Medium |
| D12 | `cloud-load-balancers/guide.md` ~59 | "must" exceed ALB timeout | AWS: "we recommend" [A] | Low |
| D13 | `cloud-load-balancers`; `tcp`; `tcp-congestion-control`; `latency-performance` | Wrong or invented `section` fields (RFC 6928 §6/§12, BBR §2.9, CUBIC §3.3, `rfc6928` 5.1) | Real titles differ [A] | Low |
| D14 | `ebpf-xdp`; 6 other files | "not verified in this run" in learner-facing text | Remove or verify [V] | Low |
| D15 | `latency-performance/guide.md` ~98 | 63% fan-out example cited to a page that has no example | Derivation correct; page is an abstract [A] | Low |
| D16 | `README.md` | 6 topics with material, 58 glossary terms | 48 and 67 [V] | Low |

## Appendix B: commands run

```
npm ci; npm run validate     # 0 errors, 18 warnings
npm test                     # 34 pass
npm run build                # 98 pages indexed
node scripts/check-references.mjs   # 264 URLs: 264 ok, 0 unverifiable, 0 dead
node scripts/research/select-candidates.mjs --domain networking --limit 12
gh pr view 12 ...            # PR description
grep / node one-liners       # counts used in this report
```

A passing link check means each URL loads. It does not mean the page supports the sentence that cites it.

## Appendix C: sources consulted for external findings

Search-result and abstract level unless stated.

- Dunlosky et al. (2013), *Improving Students' Learning With Effective Learning Techniques*, Psychological Science in the Public Interest 14(1): https://scholars.duke.edu/publication/954654
- Roediger and Karpicke (2006), *Test-enhanced learning*: https://pubmed.ncbi.nlm.nih.gov/16507066/
- Cepeda et al. (2006), *Distributed practice in verbal recall tasks*: https://pubmed.ncbi.nlm.nih.gov/16719566/
- Kalyuga (2007), *Expertise reversal effect and its implications for learner-tailored instruction*: https://link.springer.com/article/10.1007%2Fs10648-007-9054-3
- Kirschner, Sweller and Clark (2006), *Why minimal guidance during instruction does not work*: https://caseresources.hsph.harvard.edu/resource/why-minimal-guidance-during-instruction-does-not-work
- Brunmair and Richter (2019), *Similarity matters: a meta-analysis of interleaved learning*: https://pubmed.ncbi.nlm.nih.gov/31556629/
- Ericsson, Krampe and Tesch-Römer (1993): https://lirias.kuleuven.be/316700 ; Macnamara and Maitra (2019): https://hhs.purdue.edu/skill-learning-and-performance-lab/wp-content/uploads/sites/43/2024/08/macnamara-maitra-2019-the-role-of-deliberate-practice-in-expert-performance-revisiting-ericsson-krampe-tesch-romer.pdf
- Google SRE book, *Effective Troubleshooting*: https://sre.google/sre-book/effective-troubleshooting/
- Wallat et al., *Correctness is not Faithfulness in RAG Attributions* (preprint): https://arxiv.org/pdf/2412.18004
- *Detecting and Correcting Reference Hallucinations in Commercial LLMs and Deep Research Agents* (preprint): https://arxiv.org/pdf/2604.03173
- AWS regional NAT gateways (docs): https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateways-regional.html ; announcement: https://aws.amazon.com/about-aws/whats-new/2025/11/aws-nat-gateway-regional-availability

## Appendix D: status of P0-1 (2026-12-03)

P0-1 (fix known defects, remove process language) was carried out on branch `audit/v1-p0-fixes`, uncommitted at the time of writing. Each fixing agent opened the sources behind every sentence it changed; I re-checked the Node `keepAliveTimeout` default (5000 ms) and the regional NAT gateway pages myself.

| Defect | Status |
|---|---|
| D1 NAT 55,000 per destination; worked example relabelled | Fixed (`nat`, `connection-management`) |
| D2 regional NAT gateways | Fixed (`vpc-fundamentals`, `nat`) |
| D3 NLB keepalive vs ALB | Fixed (`cloud-load-balancers`) |
| D4 Node `keepAliveTimeout`, Agent defaults | Fixed (`connection-management`) |
| D5 NAT port-exhaustion metric | Fixed (`ErrorPortAllocation`) |
| D6 Nagle attribution | Fixed (`tcp`) |
| D7 `TCP_USER_TIMEOUT` vs keepalive | Fixed (`tcp`) |
| D8 ndots citation | Fixed: cited to `resolv.conf(5)`; ping claim removed (`kubernetes-networking`) |
| D9 32/33-segment inconsistency | Fixed: both guides quote the RFC 6928 table (33 segments: 3 vs 5 round trips) |
| D10 243× vs 1,024× | Fixed: 243 attributed to the source and explained as 3⁵ attempts; 4⁵ = 1,024 derived |
| D11 RFC 6056 sections, wildcard wording, port-pool inference | Fixed (`sockets-ports`) |
| D12 "must" vs "recommend" | Fixed |
| D13 wrong `section` labels | Fixed in the 12 audited topics only; the other 36 topics were not checked |
| D14 process language | Fixed: `grep -r "in this run|not verified here" domains` returns nothing |
| D15 63% fan-out citation | Fixed: labelled as derivation |
| D16 README counts | Fixed |

Not done: P0-2 (claim anchors) and P0-3 (core path). Process language was removed by rewording or deleting; the claims behind it were not independently re-verified beyond `tcp_syncookies`, which now cites the kernel documentation. The fixes themselves have not had a second independent review pass.

### Update 2026-12-04: D13 extended to all topics

Every `section` value in every topic's `references` was checked against the live source (1,234 parts across all 48 topics; every URL fetched). Fifteen RFC section titles in 11 topics were wrong or paraphrased (bgp, anycast-global-traffic, ddos-mitigation, dns, ethernet-arp, http-caching, icmp-mtu, overlay-networks, realtime-protocols, udp, vpn-tunneling) and were replaced with the RFC's own titles, read from the RFC text. Not checkable by title and left as they were: bare section-number lists (tls, http), free-text descriptions (for example `REQ-4`, option lists), and NIST PDFs. The only title-style miss still reported (dns, RFC 2181 section 9) is a false positive from the checker stripping parentheses. This corrects labels only; it does not re-verify that each cited section supports the sentence it is attached to.

Still open from P0-1: the independent second review pass of the Appendix A fixes.

### Update 2026-12-05: independent second review of the P0-1 fixes

Three reviewers each took one group of the changed lines (the diff from #13, 25 files, about 300 added lines) and checked every factual sentence against the primary source. They were given the diff and the topic files only, not the audit or the author's reasoning, and made no edits. AWS group: nat, cloud-load-balancers, vpc-fundamentals, network-attacks. Transport group: tcp, sockets-ports, connection-management, timeouts-retries. Advanced group: tcp-congestion-control, latency-performance, kubernetes-networking and the eight-file process-language removals (ebpf-xdp, dhcp, dns-operations, anycast-global-traffic, ethernet-arp).

| Group | Result | Findings |
|---|---|---|
| AWS | Pass with minor fixes | 35 supported; 3 overstated, 1 unverified (sysctl value 0, unchanged) |
| Transport | Pass with minor fixes | 29 supported; 1 overstated, 1 partly unverified |
| Advanced | Fail until fixed | 31 supported; 6 overstated, 2 unsupported, 2 wrong or partly wrong, 1 missing version caveat, 1 unverified |

All original Appendix A fixes (D1 to D12, D15) held. The reviewers found problems in the process-language rewrites and nearby text, not in the headline defects. Fixed in commits 1d27b6e, c94ac61 and the one that records this note:

- dns-operations: "failover takes at least as long as the cached TTL" was wrong; now "up to one TTL plus detection time", and the resolver-versus-client point notes EDNS Client Subnet.
- ebpf-xdp: "does not name products" was false (the source cites Facebook's SHIV and Droplet).
- kubernetes-networking: added the kube-proxy version note (iptables default in 1.37, nftables planned, IPVS deprecated since 1.35; some plugins replace kube-proxy); labelled the no-listener sentence as inference.
- latency-performance notes: "standard initial window" corrected to RFC 6928 (Experimental).
- tcp-congestion-control: the `ss` wscale separator is flagged as version-dependent.
- nat notes, connection-management, cloud-load-balancers notes, network-attacks: re-cited or reworded overstated statements.
- sockets-ports: Recv-Q and Send-Q on listeners now cite sock_diag(7).

Not changed, by choice: uncited but hedged statements (ethernet-arp cloud broadcast behaviour, dhcp resolv.conf overwrite, ebpf-xdp observability, "percentiles not averages" advice, anycast TTL caching); the 63% fan-out figure is arithmetically correct and labelled a derivation, but was never checked against the paper because only its abstract page is available. The reviewers are model agents; their quotes were spot-checked by me for the four findings that changed text (Kubernetes version note, Cilium page, ss(8) wscale, sock_diag), not for every row. P0-1 acceptance ("a second reviewer pass returns pass") is met after these fixes, but the fixes themselves were not re-reviewed.


### Update 2026-12-05: re-review of fixes and anchors for all 19 core-path topics

- **Re-review of the second-review fixes.** A blind reviewer re-checked every sentence changed in `fb7e5ac..6a317e6` against its source: PASS, no WRONG or STALE claims. Four minor wording items were fixed (RFC 4987 syncookie wording, kube-proxy plugin wording, `ss` separator hedge; the Node 511 backlog now cites the Node docs).
- **Claim anchors.** Every core-path topic now has anchors: 312 across the 19 topics (282 repo-wide before this group; the check reports all quotes found). Anchors cover numbers, defaults, limits and must/should wording that the prose took from a fetched source.
- **Prose corrections found while anchoring:** RFC 9112 asynchronous close is "ought to", not "must"; ARP cache entries need an invalidation mechanism, they are not required to time out; RFC 4787 allows shorter UDP NAT timers for well-known destination ports; the 1.1x retry figure is "in the general case"; PATCH idempotency and 0-RTT wording now match RFC 5789 and RFC 8446/8470.
- **Not anchored:** `linux-if-ether` (git.kernel.org serves an anti-bot page), `docker-networking` default pools (source text contains `"`), TLS handshake round-trip counts (derived, not stated), `tcp_syn_retries` 131 s (source typo), several derived MTU and size figures, and many descriptive references.
- **Limits.** The checker proves a quote is still on the page, not that it supports the claim. Anchors were drafted by model agents and verified mechanically; a human has not reviewed whether each quote supports its `supports` text. The anchor quotes were not independently re-reviewed.

### Update 2026-12-05: review findings fed back into the research workflow

The classes of mistake found by the audit and the two review rounds are recorded in `research/LESSONS.md` (L1 to L12), each with a rule and who catches it. The daily, weekly and init prompts and the independent reviewer read it, reports gain a "Lessons checked" section, and `RULES.md` section 10 makes it binding. Section titles are now checked by `scripts/check-sections.mjs` (weekly, next to the anchor check; 40 known non-title values are listed in `research/sections-known-unchecked.json`, which agents cannot edit). The weekly prompt now reads the anchor and section reports; before this change it did not read the anchor report. Not done: nothing yet forces a new numeric claim to have an anchor, so L3, L5 and L9 still depend on the reviewer for new text.
