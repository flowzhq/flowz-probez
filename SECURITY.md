# Security policy

## Reporting a vulnerability

Please report security issues privately to **security@codeflowz.ai**, or through
[GitHub's private vulnerability reporting](https://github.com/flowzhq/flowz-probez/security/advisories/new),
rather than in a public issue. Include steps to reproduce and the version you are running
(`probez --version`). You can expect an initial response within a few business days. We will tell
you when a fix is released and credit you in the changelog unless you would rather we did not.

## Supported versions

Fixes go into the latest minor release. probez is pre-1.0, so upgrading to the latest version is
the supported path.

| Version | Supported |
| --- | --- |
| 0.8.x | Yes |
| < 0.8 | No |

## In scope

Anything that breaks the guarantees probez makes about your data:

- data leaving the machine, by any path other than a reader you configured for `probez explain`
- `probez view` reachable from anything but loopback, or without its per-run token
- probez writing outside its data directory (other than `probez hook --install`, which edits
  `~/.cursor/hooks.json` when you run it), or running a program other than the three it documents
- `probez export --darken` leaving a name, path, prompt or credential readable
- the store being readable by other users on the machine

## The short version of how probez handles your data

- It reads the agents' session logs, and inside a repository only git's reflog (and, where that
  does not reach back far enough, a read-only `git log`).
- It writes only under `~/.probez` (or `--data-dir`), owner-only.
- It never opens an outbound connection. The view listens on `127.0.0.1` behind a per-run token.
- Nothing in the store is redacted: prompts, shell commands and file paths are kept as written. Treat
  `~/.probez` like the repositories it describes.

Each of these is checked in CI. The full account, file by file and source by source, is in
[docs/security-model.md](docs/security-model.md), and the reasoning in
[docs/adr](docs/adr/README.md).
