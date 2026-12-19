<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.png">
    <img src="docs/logo.png" alt="probez" width="320">
  </picture>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/probez-cli"><img src="https://img.shields.io/npm/v/probez-cli.svg" alt="npm"></a>
  <a href="https://github.com/flowzhq/flowz-probez/actions/workflows/ci.yml"><img src="https://github.com/flowzhq/flowz-probez/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/node/v/probez-cli.svg" alt="node"></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/probez-cli.svg" alt="license"></a>
</p>

<p align="center">
  <strong>See what your coding agents actually did. Every session, measured locally.</strong>
</p>

probez is a profiler for coding agents: it measures what they spend their work on. Agents already
log every session (each LLM call, every tool call, the time between them); probez reads those logs,
turns them into one record per LLM round, and shows where the work and the money went. It runs on
your machine, needs no account, and sends nothing anywhere.

<p align="center">
  <img src="docs/view-overview.png" alt="probez view: spend against the period before, spend by day and by model, and the top findings" width="900">
</p>

## What it answers

- **Where did the money go?** Spend by project, session, model, agent and kind of work.
- **Why did this session cost so much?** Down to the round, and the tool call inside it.
- **How much was rebuilding context?** Rounds spent reading, searching and re-reading the
  repository, against rounds spent changing it.
- **Did the context window fill up?** Peak occupancy per task, and every compaction.
- **What went wrong?** Failed tool calls, told apart from the ones that only looked like failures.

It reads Claude Code, Codex, Cursor, GitHub Copilot (CLI and Visual Studio), Pi, OpenCode, Goose and
Cline. [What each one records](docs/sources.md), and what is measured or estimated.

## Quick start

Needs **Node 22+**. Nothing else to install, since probez has zero runtime dependencies.

```bash
npm install -g probez-cli    # or put `npx probez-cli` wherever `probez` appears
cd ~/any/project-you-work-in
probez                       # collect this project's sessions, then summarize them
probez view                  # open the profiler in your browser
```

The history is already on disk, so the first run reads months of sessions you have already had.
Run it again to catch up; it reads only what changed. `probez collect --all` does every project on
the machine.

```console
$ probez probez

probez  probez  ~/Dev/workspace/probez

  sessions   7         rounds   198      tasks  25
  tokens     22.2M in · 114.2K out
             396 new · 788.4K cached · 21.5M reused  (96% reused)
  span       Oct 11 – Oct 18, 2026
  top tools  Bash 159 · Edit 28 · Read 4 · Artifact 3 · AskUserQuestion 3

  up to date, 7 sessions unchanged
  → ~/.probez/projects/probez-fe64e716/rounds.jsonl
```

That is probez run on its own repository: the sessions it was built in.

## Documentation

| | |
| --- | --- |
| [Sources](docs/sources.md) | Which agents, where their logs are, what is measured and what is estimated |
| [The view](docs/view.md) | The browser profiler: Insights, Findings, Explorer, the trace of one task |
| [The CLI](docs/cli.md) | Every command, the search language, errors, trails, questions, explain |
| [Your data](docs/data.md) | The round record field by field, clearing it, and sharing a project |
| [Security model](docs/security-model.md) | Exactly what probez reads, writes and runs, source by source |
| [Decision records](docs/adr/README.md) | Why it is built the way it is |
| [SECURITY.md](SECURITY.md) | How to report a vulnerability |
| [CHANGELOG.md](CHANGELOG.md) | Every release |

## How it is built

Three properties are part of the product, and CI checks each one on every pull request rather than
trusting a promise ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)):

- **Zero runtime dependencies.** `package.json` has no `dependencies` block.
- **No outbound network.** No HTTP client anywhere in `src/`. `probez view` listens on `127.0.0.1`
  only, behind a token that is new on every run, and the page loads nothing from another origin.
- **It only reads.** Three files may start a program, each by argv and never through a shell, and
  one file may look inside a repository, read-only.

## Privacy

**probez sends nothing anywhere, unless you configure a reader and press explain.** No network
calls, no telemetry, no account, no upload path. Everything stays under `~/.probez` on your machine.
The one exception is [explain](docs/cli.md#explain-the-same-question-read-back-by-your-own-llm), which runs a
command you name, on a question you name, with that question's calls and nothing else — and which
does not exist until you write the file.

It does read your real work. `rounds.jsonl` holds prompts and assistant messages in full, and tool
inputs including file paths and shell commands. One repository outside the agent's session directory
is looked into too, for the commit each task started from: `.git/logs/HEAD` in the project, read-only
— and, only where that log does not reach back to the task, one run of `git log` in that directory,
as argv with no shell, taking no lock and writing nothing. Nothing is kept from either but the hash,
and a machine with no git installed behaves exactly as it did before. The verbatim session copies
beside it hold more still: the full reasoning text and full tool output the round record leaves out.

Nothing in the store is redacted. A credential typed into a shell command is stored exactly as
typed. The store is written owner-only, and `collect` tightens anything it finds looser. Redaction
exists for one thing and one only — `probez export --darken`, which redacts what *leaves* and never
what is kept, described under [Sharing a project](docs/data.md#sharing-a-project). Treat `~/.probez` with the
same care as the repositories it describes, and read [the security model](docs/security-model.md) before sharing any
of it.

## Who builds it

probez is developed and maintained by the [flowz](https://github.com/flowzhq) team, and contributed
as open source under the MIT license.

## Contributing

Bug reports, ideas and pull requests are welcome. [CONTRIBUTING.md](CONTRIBUTING.md) covers running
from source, the four rules that shape the codebase, and the release checklist. What is planned is
in [ROADMAP.md](ROADMAP.md) and the [issues](https://github.com/flowzhq/flowz-probez/issues);
questions go to [Discussions](https://github.com/flowzhq/flowz-probez/discussions).

## License

MIT. See [LICENSE](LICENSE).
