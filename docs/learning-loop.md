# Learning loop (operating model from 2026-12-06)

The repository exists first for the owner's learning; sharing comes later. A topic is finished when the
reader can answer its questions and complete its lab, not when its anchors are complete.

## One vertical slice per topic, one pull request

1. **Write** `notes.md` and `guide.md` to `docs/content-spec.md`, anchoring every number, default and
   must/should claim while writing (the anchor gate enforces this). No separate anchor batches afterwards.
2. **Questions**: 5 to 8 scenario questions in `questions/<topic>.yaml`, each answerable from the guide.
3. **Lab**: a `## Lab` section in the guide (between `## Practical examples` and `## Failure modes`) that
   runs in 20 minutes on a laptop with Docker. Every output shown is captured from a real run and labelled
   with the version it came from (content-spec rule 8, LESSONS L1).
4. **Merge when green.** The topic stays `draft`.
5. **Reader pass**: the owner reads, answers, runs the lab and reports where they got stuck. The fix goes
   in the next pull request. Only the owner can then mark the topic `reviewed`.

## What we stopped doing

- Coverage-chasing anchor batches. `claim-coverage` stays a weekly report; the anchor gate stays in CI.
- New networking content. Networking is frozen until its core path has questions and labs.

## Order of work

Databases (PostgreSQL) first, in curriculum order, because it is the owner's immediate job need.
Two or three complete slices before any further topics, so the reader pass can change the template.
