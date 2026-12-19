# 0001. Zero runtime dependencies

- Status: Accepted
- Date: 2026-08-14 (recorded 2026-12-19)

## Context

probez reads people's full agent transcripts: prompts, shell commands, file contents. Anyone
deciding whether to run it has to trust everything it executes. Every runtime dependency adds code
they would need to audit, and an install-time supply-chain path to their machine.

## Decision

`package.json` has no `dependencies` block. Everything probez does at runtime uses Node's standard
library. Build and test tooling (TypeScript, Vite, React for the bundled view, Vitest) lives in
`devDependencies` and is not shipped as code to run: the view is pre-built into static files.

CI fails if `dependencies` is ever non-empty.

## Consequences

- An audit of what runs is an audit of this repository and Node itself.
- `npm install -g probez-cli` installs one package.
- probez carries its own small implementations where a library would usually be used: argument
  parsing over `node:util` `parseArgs`, a msgpack reader (`src/msgpack.ts`), SQLite through Node's
  built-in `node:sqlite`, which is why OpenCode and Goose need Node 22.13+.
- Some code is more than a library call would be, and is tested as such.

## Alternatives considered

- **Allow small, well-known dependencies.** Turned down: there is no line that stays put, and the
  claim "zero" is checkable by anyone in one second while "only a few" is not.
- **Bundle dependencies into a single file.** Turned down: hides the code from the audit rather
  than removing it.
