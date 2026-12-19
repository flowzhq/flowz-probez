# Architecture decision records

A decision record says what was decided, why, and what it costs, in about a page. It is written
once, when the decision is made, and not edited afterwards: a decision that changes gets a new
record that supersedes the old one, so the history of the reasoning survives.

Write one when a change would be hard to reverse, or when a reviewer would otherwise ask "why not
just…?". A new runtime dependency, a new way for data to leave the machine, a change to the round
record, a new source with a different discovery model: each of these is a record first and a pull
request second. Copy [`template.md`](template.md), take the next number, and open it as its own PR
or as the first commit of the PR that implements it.

| # | Decision | Status |
| --- | --- | --- |
| [0001](0001-zero-runtime-dependencies.md) | Zero runtime dependencies | Accepted |
| [0002](0002-no-outbound-network.md) | No outbound network; the view listens on loopback only | Accepted |
| [0003](0003-one-record-per-llm-round.md) | One record per LLM round as the unit of measurement | Accepted |
| [0004](0004-read-only-outside-the-store.md) | Read-only outside the store | Accepted |
| [0005](0005-publish-from-ci.md) | Publish releases from CI with provenance | Accepted |

Records 0001 to 0004 were written down in December 2026 for decisions made when probez started in
August 2026; until then they lived in CONTRIBUTING.md and docs/PRD.md, which still state the rules.
The records hold the reasoning and the alternatives that were turned down.
