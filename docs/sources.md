[README](../README.md) · [Sources](sources.md) · [The view](view.md) · [The CLI](cli.md) · [Your data](data.md) · [Security model](security-model.md) · [Decisions](adr/README.md)

# Sources

probez reads the logs each coding agent already writes. There is nothing to install in the agent and
nothing to turn on first, so the first `collect` reads every session already on disk. A repository
worked on in more than one agent is one project; each round records which agent produced it, and
`--source` or `source:` filters by it.

| Agent | Read from | Tokens and cost | Notes |
| --- | --- | --- | --- |
| [Claude Code](https://claude.com/claude-code) | `~/.claude/projects` | Measured | Subagents are sessions of their own |
| [Codex](https://github.com/openai/codex) CLI | `~/.codex/sessions` (or `$CODEX_HOME/sessions`) | Measured | |
| [Cursor](https://cursor.com) | `~/.cursor/projects` | Measured once `probez hook --install` is set up | The hook is not retroactive: earlier turns stay without tokens |
| [GitHub Copilot](https://github.com/github/copilot-cli) CLI | `~/.copilot/session-state` (or `$COPILOT_HOME/session-state`) | Output measured, input **estimated** | Input is a session total at each shutdown, split by output share |
| Visual Studio Copilot Chat | `<project>/.vs/<solution>/copilot-chat` | Measured, from `%TEMP%\VSGitHubCopilotLogs`, while that log exists | Not found by `--all`: name the project or run probez inside it |
| [Pi](https://pi.dev) | `~/.pi/agent/sessions` (or `$PI_CODING_AGENT_SESSION_DIR`) | Measured | |
| [OpenCode](https://opencode.ai) | `~/.local/share/opencode` (or `$XDG_DATA_HOME/opencode`) | Measured | Needs Node 22.13+ (built-in SQLite) |
| [Goose](https://goose-docs.ai) | `~/.local/share/goose/sessions` (`%APPDATA%\Block\goose\data\sessions` on Windows) | Measured | Needs Node 22.13+ (built-in SQLite) |
| [Cline](https://cline.bot) | `~/.cline/data`, and its VS Code extension's storage | Measured | |

Cost is the API list rate for the model, the same for every source, from the table in
[`src/pricing.ts`](../src/pricing.ts). A round on a model with no rate has no cost and is listed as a
finding rather than guessed at. Rates can be overridden under **Settings › Pricing** in the view.

## Collecting

```bash
probez collect                # the project in the current directory
probez collect ~/Dev          # every project under a folder
probez collect --all          # every project on this machine
```

Run it again whenever you want to catch up; it reads only what changed. With `--all`, a project
that cannot be collected is reported and stepped over, the rest are still collected, and the
command exits non-zero. `probez` with no command collects the current project first, then
summarizes it, so it can stand in for `collect`.

## Cursor token usage

Cursor transcripts do not record token counts. Install the stop hook once:

```bash
probez hook --install
```

Cursor's `stop` hook writes each parent-agent turn's tokens into `~/.probez/cursor-usage.jsonl`.
The next `probez collect` attaches them to matching Cursor tasks, split across tool-using rounds by
the same weights as the work categories rather than onto a trailing prose-only reply. Turns from
before the hook was installed stay without Tokens and Cost; `collect` cannot invent usage for them.

## GitHub Copilot CLI

Copilot CLI's log gives a real output-token count per round, and a session-wide input total at each
shutdown. probez splits that total across the stretch's rounds by output share. It is an estimate
for cost and is never read as context; the context size Copilot records at each shutdown is. A
stretch that never shut down cleanly (killed, or resumed again first) has no input usage, which is
ordinary for `--resume`.

## Visual Studio Copilot Chat

Visual Studio writes each chat inside the project, under `.vs/<solution>/copilot-chat`, with no
per-user directory listing every project that has one, so `--all` cannot find them: name the
project by path, or run `probez collect` inside it. That file has no per-turn timestamp and no token
counts, and Copilot's reasoning is encrypted at rest.

Tokens, cost and context come instead from Visual Studio's own log, `%TEMP%\VSGitHubCopilotLogs`,
which records every model call. Each `collect` on a project with Visual Studio chats copies what
those logs hold into `~/.probez/copilot-vs-usage.jsonl`. A round gets the calls it made summed for
Tokens and Cost, and the largest single prompt among them for context, measured against the prompt
cap Copilot puts on the model (128,000 for `gpt-5-mini`, not OpenAI's 272,000).

**This only works for chats whose log still exists.** Visual Studio keeps these logs briefly, a new
one each launch, so a chat from before probez first read its log has no usage and never will. Cost
is at the API list rate; Copilot itself bills by premium request, not by token. With two Copilot
Chat windows answering at once, the log does not say which call belonged to which, and a call can
land on the wrong one.
