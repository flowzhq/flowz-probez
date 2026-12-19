# 0003. One record per LLM round as the unit of measurement

- Status: Accepted
- Date: 2026-08-14 (recorded 2026-12-19)

## Context

Each agent logs in its own shape, built for replaying a conversation: Claude Code writes one JSONL
line per content block, Codex a rollout of events, Cursor a transcript without usage, OpenCode and
Goose a SQLite database. None of them is a shape you can sum, compare across agents, or query.

## Decision

Every source is normalized into one JSON object per LLM round (one model call and the tool calls it
made), appended to `~/.probez/projects/<project>/rounds.jsonl`. Sessions, tasks and projects are
derived from rounds; they are never stored as their own source of truth. The record is documented
field by field in [docs/data.md](../data.md). A verbatim copy of each session file is kept beside
it, so a schema change can rebuild the rounds without the agent's original log.

## Consequences

- Every view, query and export works the same for every agent.
- Cost, tokens and time add up across levels because each is summed from the same rounds.
- Where an agent does not log something per round (Copilot CLI input tokens, Cursor without its
  hook), the field is null or estimated, and that is stated rather than hidden
  ([docs/sources.md](../sources.md)).
- Changing the record is a schema change, and needs a rebuild path.

## Alternatives considered

- **One record per session.** Turned down: too coarse to say what a single expensive step was.
- **One record per tool call.** Turned down: cost and tokens belong to the model call, not to the
  tools it asked for.
- **Query the agents' own formats in place.** Turned down: nine readers in every command.
