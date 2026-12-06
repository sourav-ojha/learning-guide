# Design: per-sentence anchor gate

Status: proposal, nothing built. Author's recommendation: build it in two stages (below).

## Problem

The anchor gate (`scripts/lib/anchors.mjs`, `claimCitations`) is per reference. One verbatim anchor on a source clears every risky sentence that cites that source. The independent audit found 276 risky claims with no anchor behind them, in documents that pass the gate. The gate proves "this source has been looked at", not "this claim has been checked".

Measured on `main` (2026-12-05): 662 sentences carry a number-with-unit or must/should/default wording next to a `[@id]`. 79 of them cite more than one reference. A crude check (an anchor's `supports` line shares at least half its content words with the sentence) matches 421 and leaves 241, which is close to the audit's 276. So the gap is real and the heuristic is not far off, but it is too noisy to be a gate by itself.

## Options

1. **Tighter heuristic, no schema change.** Gate on word overlap between the sentence and `supports`. Cheap, but a paraphrase fails and an unrelated overlap passes. It would fail good prose and pass bad prose. Rejected as the gate; useful only as a hint.
2. **Explicit link (recommended).** Each anchor names the claim it backs. The gate requires every risky sentence to be linked to an anchor on a reference it cites.
3. **Per-sentence reference blocks.** Move quotes inline next to the sentence. Readable for reviewers, but it bloats the prose and breaks the word budgets. Rejected.

## Recommended shape

Prose: a short claim tag after the citation, only on risky sentences.

```
A router must not fragment IPv6 packets in transit [@rfc8200 #no-transit-frag].
```

Frontmatter: the anchor lists the tags it backs.

```
anchors:
  - quote: "unlike IPv4, fragmentation in IPv6 is performed only by source nodes"
    supports: "Only the source fragments in IPv6"
    claims: [no-transit-frag]
```

Gate rules, per document:

- Every risky sentence must carry a `#tag` on at least one citation, and that tag must appear in a `claims` list on an anchor of the same reference. (Missing or dangling tag: error.)
- A tag may back several sentences. A sentence may carry several tags when it makes several claims.
- `claims` entries that no sentence uses are a warning (stale).
- Tags are `[a-z0-9-]`, unique per document, 3 to 40 characters.
- Existing unlinked risky sentences go in a baseline, one entry per `file + sentence hash`, ratchet-only like `research/anchor-baseline.json`. The bot may not edit it.

What this buys: a reviewer can open a sentence, follow the tag to one quote, and judge it. `check-anchors` still verifies that the quote exists on the page, so source drift on a specific claim is detected, not just drift somewhere on the page.

## Costs and risks

- **Migration.** 241 to 276 sentences need tags. About half can be linked automatically from the overlap heuristic and confirmed by a reviewer; the rest need a human or an agent with the source in front of them. This is the same size of job as the baseline burn-down (#34), which took one pass.
- **Prose clutter.** `#tag` inside the citation is visible in the rendered site unless the renderer strips it. The site build must hide the tag (`site/` change) or the citation syntax must stay `[@id]` with the tag in a trailing HTML comment. Decide before building. Recommendation: keep `[@id]` clean and put the tag in a comment: `<!--c:no-transit-frag-->`.
- **Heuristic detection stays.** The risky-sentence detector is still a regex. It misses claims phrased without numbers or modals ("TLS 1.3 removed renegotiation"), and it flags harmless ones. The gate cannot be stronger than the detector. Say so in the contributor docs.
- **Bot burden.** The daily and weekly prompts need two more lines, and agents will sometimes tag a sentence to an anchor that does not support it. The audit step (independent reviewer reads sentence plus quote) remains the only check on that. The gate cannot judge support.
- **False confidence.** A linked claim looks verified. It is only as good as the `supports` line review. Keep the audit as a periodic job.

## Plan

Stage 1 (small, no schema change): ship a report-only script, `scripts/claim-coverage.mjs`, that lists risky sentences with no overlapping anchor. It feeds the weekly report and the next audit, and tells us the real false-positive rate before we commit to a gate.

Stage 2 (after stage 1 has run for two weekly cycles): add `claims` to the schema, the tag syntax, the gate, the baseline, the site stripping and the prompt changes in one PR (CODEOWNERS-protected paths, so it needs the owner's review), then migrate in a second PR.

## Decision needed

Tag syntax: inline `#tag` in the citation, or a trailing comment. Recommendation: the comment, because it leaves the rendered prose and every existing `[@id]` parser unchanged.

## Not covered

PDFs (`check-anchors` still cannot read them), claims with no number or modal wording, and whether a quote truly supports a claim. Those stay human or audit decisions.
