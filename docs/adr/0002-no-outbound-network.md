# 0002. No outbound network; the view listens on loopback only

- Status: Accepted
- Date: 2026-08-14 (recorded 2026-12-19)

## Context

Agent transcripts contain source code, credentials typed into shells and private conversations.
A tool that measures them is only trustworthy if it cannot send them anywhere, and a setting that
turns telemetry off is a promise, not a property.

## Decision

probez opens no outbound connection. There is no HTTP client, no telemetry, no update check and no
upload path in `src/`. `probez view` listens on `127.0.0.1` only, requires a token that is new on
every run and a matching `Host` header, and the page it serves loads nothing from another origin.

The one way anything leaves is `probez explain`, which runs a command the user wrote into
`reader.json` on one question they chose ([0004](0004-read-only-outside-the-store.md)).

CI checks each part separately: no `fetch(`, no `node:https`/`net`/`tls`/`dns`/`dgram`, every
`.listen(` passes the loopback host, and no off-origin `src`/`href` in the page.

## Consequences

- The privacy claim can be verified by reading one CI job.
- No usage analytics: we learn what people use only from issues and conversations.
- Prices are a table in the source (`src/pricing.ts`), updated by release, never fetched.

## Alternatives considered

- **Opt-in telemetry.** Turned down: an off switch still means the code path exists.
- **Fetching current prices.** Turned down for the same reason; a stale price is visible and
  correctable in Settings, an outbound call is not.
