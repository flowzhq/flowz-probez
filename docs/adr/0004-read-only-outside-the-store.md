# 0004. Read-only outside the store

- Status: Accepted
- Date: 2026-08-14 (recorded 2026-12-19)

## Context

probez runs over directories other tools own: the agents' session folders and the repositories
the agents worked in. Writing there, or running programs there, could corrupt them or do something
nobody asked for.

## Decision

probez writes only under its own data directory (`~/.probez`, or `--data-dir`), owner-only.
It reads the agents' session files, and inside a repository only git's `HEAD` reflog, for the commit
a task started from, with one read-only `git log` where the reflog does not reach back far enough.
Three files may start a program, each with argv and never through a shell:

- `src/open.ts` opens a browser on the view's URL.
- `src/git.ts` runs `git log` and `git config --get user.name`, read-only.
- `src/reader.ts` runs the command the user wrote into `reader.json`, for `probez explain`.

The one exception to "writes only under the store" is `probez hook --install`, which edits
`~/.cursor/hooks.json` when, and only when, the user runs it.

CI checks that `child_process` appears in those three files and nowhere else, that none of them use
a shell, and that only `src/git.ts` looks inside a repository.

## Consequences

- Uninstalling probez is deleting `~/.probez`.
- Some answers stay unavailable on purpose: probez does not run tests or inspect the working tree.

## Alternatives considered

- **Run `git` freely for richer context (diffs, blame).** Turned down: each added program is a new
  thing to trust, and the reflog answers the question that matters (which commit a task began on).
