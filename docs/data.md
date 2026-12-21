[README](../README.md) · [Sources](sources.md) · [The view](view.md) · [The CLI](cli.md) · [Your data](data.md) · [Security model](security-model.md) · [Decisions](adr/README.md)

# Your data

## The round record

One JSON object per LLM round, appended to `~/.probez/projects/<project>/rounds.jsonl`:

```json
{
  "session": "276c23b3-87b8-49df-a676-77675f581f08",
  "round": 25, "task": 3, "commit": "a6a209031990c6fa848742ff393dd6ca12f15db3",
  "agent": "main", "source": "claude-code",
  "id": "msg_011CfzVquKfSU9jKzuCP2Rha",
  "ts": "2026-10-13T15:47:40.867Z", "ms": 626, "gen_ms": 10097, "wait_ms": null,
  "first_input": "tool_result",
  "model": "claude-opus-5-5",
  "in_tokens": 100136, "in_uncached": 2, "in_cache_read": 95946,
  "in_cache_write": 4188, "in_cache_write_5m": 0, "in_cache_write_1h": 4188,
  "out_tokens": 833, "compaction": null,
  "mcp_server": null, "mcp_tool": null, "skill": null,
  "user_text": "",
  "text": "Both entry points, the CLI and the view's \"clear the whole store\", go through `planClear(dataDir, { before: null })`, so fixing it there covers both. Next, the CLI's plan printer:",
  "thinking_chars": 0,
  "tools": [
    {"name": "Bash", "id": "toolu_01E2hqVVnhNhTawqvEzh8PG4",
     "input": {"command": "sed -n '2085,2165p;2215,2260p' src/cli.ts",
               "description": "Read printPlan and runClear output"},
     "input_chars": 106, "result_chars": 4609,
     "is_error": false, "error_kind": null, "stderr_chars": 0, "interrupted": false,
     "patch": null,
     "emitted_at": "2026-10-13T15:47:41.493Z", "result_at": "2026-10-13T15:47:41.584Z", "ms": 91}
  ],
  "events": [
    {"type": "tool_result", "ts": "2026-10-13T15:47:31.396Z", "chars": 9905,
     "tool_call_id": "toolu_01R786K8WBEzbCkKkNt7tB5c"},
    {"type": "reasoning", "ts": "2026-10-13T15:47:40.867Z", "chars": 0},
    {"type": "text", "ts": "2026-10-13T15:47:40.870Z", "chars": 179},
    {"type": "tool_call", "ts": "2026-10-13T15:47:41.493Z",
     "tool_call_id": "toolu_01E2hqVVnhNhTawqvEzh8PG4"}
  ]
}
```

Six of those repay a second look:

- **`in_tokens` is the sum of the fields after it**, and the last is usually almost all of it. Cache
  reads bill at a fraction of the rate, so the total alone is a poor guide to what a round cost.
- **`ms` is not how long the round took.** It spans the records the round wrote; `gen_ms` starts
  from the input that prompted it, so it includes the wait before the model said anything.
- **`is_error` is the harness's flag**, meaning the call was accepted — a `Bash` call whose test
  suite fails still comes back `false`. `stderr_chars` and `interrupted` are what actually happened.
- **`commit` is the task's starting point, at full length**, and it is the same on every round of
  the task. It is `null` for a project that is not a git checkout, which is also what a task older
  than the repository's first commit, and a repository neither the reflog nor the commit history
  can be read from, both look like.
- **`hooks` is absent here, as it is on every round no hook added text to.** Where a Claude Code
  hook returned `additionalContext`, the round that read it carries `{"event", "name",
  "tool_call_id", "chars", "text", "ts"}` for each answer, in full. An answer about a tool call comes
  back with that call's result, so it sits on the round after the call; `tool_call_id` names it.
  A `SessionStart` answer adds `trigger` — `startup`, `resume`, `clear` or `compact` — since the
  hook runs again after every compaction. A `PreToolUse` hook that refused the call is an answer
  too, with `"blocked": true`: its message is what the model got back instead of a result.
- **`darkened` is absent here, and is `true` on every round of a project that arrived darkened** —
  see [Sharing a project](#sharing-a-project). It rides on the round rather than beside it because
  a `.jsonl` export has no manifest to carry it, so the mark survives a file someone cut down by
  hand. Where it is set, the numbers on the round are real and the words are `****` or tokens.

**Not recorded:** reasoning text and tool result bodies, kept as character counts. Tool input
strings over 2,000 characters are cut to the first 200 plus a length marker; object structure and
every file path survives, and `input_chars` carries the size the cut removed.

A verbatim copy of each session file is kept alongside, so nothing is lost if you later want a field
probez does not normalize — and it is what a schema change rebuilds from. It is also where `view`
reads a result body from when you press **Show result**, which is why that works on a project
collected here and not on one that arrived as an export. Collecting every project
on a machine with a year of history took about 305 MB, of which the session copies were 284 MB and
the normalized rounds 30 MB.

Two derived files sit beside the rounds, and both are caches: `analysis.jsonl`, which `analyze`
rebuilds from the rounds every time it runs, and `readings.json`, which holds what a reader answered
about the questions you asked it about. Deleting either loses nothing that cannot be produced again
— though a reading costs a model call to produce, which is why it is kept at all.

## Clearing what you no longer need

A store grows. Almost all of it is the verbatim copies of the agent's own transcripts kept beside
the rounds — on the machine this was written on, 830 MB of 977 — so trimming those is what actually
gives the disk back.

```console
$ probez clear --before 21d

  would remove everything last active before 2026-10-14:

  probez              2 sessions    146 rounds      5 MB

  1 project touched · 0 removed entirely · 2 sessions · 146 rounds · 5 MB freed

  The agent's own session files are not touched, so `probez collect` brings back
  whatever the agent still has. An imported project does not come back.

  Remove 146 rounds from 1 project? There is no undo. [y/N]
```

**A session is the unit.** One whose last round is older than the window goes entirely, with the
archived transcript beside it; one with any newer round stays whole. So a project you still work in
keeps its recent work and gives up the rest, and a project you have not touched in months goes.
`probez clear --all` takes everything, including projects an older probez collected that this one can
no longer read, which no other command lists; `probez clear <project>` takes one.

**Nothing acts on the first press.** The plan above is printed and then asked about, and with no
terminal to ask on — a pipe, a CI job — it refuses rather than assuming, so `--yes` is how a script
says it means it. The same two operations sit under *Danger zone* in `probez view` → Settings › Data,
where the panel names the largest projects rather than only counting them.

**What is gone is only as recoverable as the agent's own files.** probez has only ever read those,
so `probez collect` brings back whatever the agent still has — and a session cleared from the store
is not remembered as cleared, so an unrestricted collect brings that back too. If what you want is a
store that stays small, `probez collect --since 30d` is the companion: it reads only the sessions
the agent has written to inside a window, and a later collect with no window still picks up the
rest. An imported project does not come back: the file it arrived as is the only other copy.

## Sharing a project

A project can be written to a file and read back on another machine, so a trace can go in a bug
report or a review the way a log does.

```console
$ probez export probez --bundle --out probez.json

  exported  probez  →  ~/probez-demo/probez.json
  616 KB · they read it with `probez import probez.json`
```

```console
$ probez import probez.json

  imported  probez

  sessions   7         rounds   198      tasks  25

  this is somebody else's work, kept apart from anything collected here
  → ~/.probez/projects/probez-16544548/rounds.jsonl
  probez view probez-16544548
```

`--bundle` writes one `.json` carrying the manifest and the analysis around the rounds; without it
you get the store's own `.jsonl`, one round per line, on stdout unless you pass `--out`. Either
imports. The same pair is in the view: **Export** under a project's **⋮**, **Import** at the foot
of the menu.

**`--darken` is how you send one to somebody outside the work.** Prompts and replies are written as
`****`; paths, commands and search terms become tokens; the project's own name goes with them. What
survives is every measurement — rounds, tasks, tokens, cost, timing, errors — and, deliberately, the
shape the analyzer reads: a path still resolves to the same target, a command still classifies as
the same kind of work, and two calls that named the same file still name the same token, so the
categories, the targets and the trails all come out. In the view it is **Darken the export**, a
toggle above the two Export items, since it changes what either one writes rather than being a third
thing to export. It redacts the file and nothing else — the view keeps showing your own work as it
is.

```console
$ probez export probez --bundle --darken --out probez-darkened.json

  exported  darkened  probez  →  ~/probez-demo/probez-darkened.json
  411 KB · they read it with `probez import probez-darkened.json`
```

It cannot be undone: the tokens are one-way and salted per export, so two exports of the same
project share none of them. A project that arrived this way says `darkened` in `probez projects`, in
the header of every read command, and beside its name in the view. Two things it does not do, which
are worth knowing before you rely on it: the counts still describe real work, so a small project's
shape may be recognisable to someone who knows it; and trails come out thinner, because an edge
built from a search term appearing *inside* a file's name cannot survive a one-way token — on this
repo's own store, 101 trails against 146.

An import is kept apart from anything collected here — a hash of the sender's project decides where
it lands, so the same name from two people does not collide, and re-importing replaces rather than
appends. Nothing in a file is executed. But nothing in it is checked either: it says whatever the
sender's agent said, and probez shows it to you as faithfully as it shows your own work. **An export
is unredacted unless it was darkened** — otherwise it holds prompts, shell commands and file paths
exactly as typed. Read one before you send it, and read [the security model](security-model.md) first.
