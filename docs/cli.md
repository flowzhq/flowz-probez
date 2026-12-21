[README](../README.md) · [Sources](sources.md) · [The view](view.md) · [The CLI](cli.md) · [Your data](data.md) · [Security model](security-model.md) · [Decisions](adr/README.md)

# The CLI

Everything the view shows, one table at a time. The levels nest, and every level has a name you can
type back:

```
project                a directory an agent was started in    its name, or its path
└─ session             one agent run                          504799b8
   ├─ subagent         one run the agent handed off           504799b8/a8261ff4
   └─ task             a user turn, and everything it led to  504799b8#3
      └─ round         one LLM call                           504799b8#3.12
         └─ tool call                                         shown in full by its round
```

| Command | What it does |
| --- | --- |
| `probez [project]` | Collect, then summarize |
| `probez projects` | Every project on this machine |
| `probez sessions` · `session <id>` | One row per session, or one session as its tasks |
| `probez tasks` · `task <id>` | One row per task, or one task and every round it took |
| `probez rounds` · `round <id>` | One row per round, or one round with every tool call |
| `probez tools` | Every tool called, and what `Bash` actually ran |
| `probez trails` · `trail <id>` | Runs of calls that followed one another into the repository |
| `probez questions` · `question <id>` | What the agent needed to know, and what finding out cost |
| `probez explain <id>` | Ask your own LLM what one question was, in a sentence |
| `probez find "<query>"` | One query over everything collected |
| `probez analyze` | Where the work went |
| `probez view` | Open the profiler |
| `probez collect` | Collect one project, or every project under a folder |
| `probez hook` · `hook --install` | Record Cursor stop-hook token usage (opt-in) |
| `probez export <project>` | Write a project out as a file to send someone, `--darken` to redact it |
| `probez import <file>` | Read a project someone sent you; `--into <project>` merges it into one of yours |
| `probez clear` | Remove a project, everything, or everything older than a window |

Lists take `--limit` and always say how many rows they withheld. `rounds` filters by `--session`,
`--task`, `--tool`, `--command`, `--kind`, `--category`, `--target`, `--agent` and `--errors`, and
`sessions` takes `--agent` too. `find` takes `--all`, `--in`, `--sort` and `--plan`.
`analyze` takes `--by`, `--split` and `--unclassified`. `trails` takes `--deep`, `--min-depth` and
`--outcome`. `questions` takes `--kind` and `--min-calls`, and `explain` takes `--again` and `--prompt`.
`clear` takes `--all`, `--before` and `--yes`, and `collect` takes `--since`.
`export` takes `--bundle`, `--darken` and `--out`, and `import` takes `--as`.
`--source` on `collect` and `projects` selects which agent directories to scan (Claude Code, Cursor,
Codex, Copilot, or all). On the read commands — `sessions`, `tasks`, `rounds`, `analyze`, `tools`, `find`,
`trails`, `questions`, `view` — the same flag filters already-collected rounds and does not restrict
discovery. `source:claude` is that filter in a query, and matches persisted `claude-code`. `--json`
works everywhere. `probez --help` lists every flag under the command it belongs to.

**What a hook told the agent is shown where the agent read it.** A Claude Code hook that returns
`additionalContext` adds text the model reads beside the prompt or a tool result, and keeps reading
on every turn after. `probez round` prints a `SessionStart` or `UserPromptSubmit` answer under the
prompt and a `PreToolUse` or `PostToolUse` answer under the call it was about, each labelled with
its event and size; `probez task` lists the prompt's under `asked`; and `round`, `task` and
`session` count them beside the tokens when there are any. `find` searches their text, and
`has:hook` and `hook:UserPromptSubmit` filter on them. A `SessionStart` hook runs again after every
compaction, so a long session can read the same briefing several times; each says why it ran
(`at startup`, `after compaction`, `after /clear`, `on resume`). A `PreToolUse` hook that refused a
call is shown under it as `blocked the call`, and the call is `error:denied`.

Cursor needs `probez hook --install` before its rounds have tokens, and a few sources estimate or
lack some counts: see [Sources](sources.md).

Every example below is probez run on its own repository: the sessions in which probez itself was
built.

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

Sessions of a project, newest last:

```console
$ probez sessions probez

  probez  ~/Dev/workspace/probez

  SESSION    SOURCE   ROUNDS  TASKS  TOOLS           IN        PEAK      OUT       COST  WORK       LAST
  b96ebc15   claude       74      5  82 ✗2        11.2M  196.1K/20%    61.6K      $6.50  Recon 62%  22 days ago
  276c23b3   claude       72      5  79 ✗1         7.8M  144.9K/14%    28.1K      $2.96  Recon 51%  22 days ago
  0d280418   claude       24      9  16 ✗1         1.7M    77.8K/8%     5.1K      $1.40  Deliv 70%  21 days ago
  934cea53   claude        5      1  4           207.7K    42.8K/4%     3.3K      $0.35  Recon 100% 21 days ago
  5c6e8215   claude        3      1  2           140.6K    47.6K/5%     1.4K      $0.33  Recon 100% 20 days ago
  a7c3b2f4   claude        4      1  3           191.7K    50.3K/5%     2.4K      $0.38  Recon 100% 20 days ago
  1b8ea982   claude       16      3  14 ✗2         1.0M    77.9K/8%    12.2K      $0.96  Recon 96%  17 days ago

  7 sessions · 198 rounds · $12.88
  `probez session <id>` shows one of them, task by task.
```

When the agent hands work to a subagent, that run is a session of its own, named for the one that
handed it over (`504799b8/a8261ff4`). It is a separate context with its own model and its own bill,
so it is counted separately rather than folded into the session that delegated it: `sessions` grows
an `AGENT` column marking each row `main` or `sub`, and `probez session <id>` says underneath a
session's own tasks what it handed off, and what that cost. A session as its tasks, each with the
commit the tree was on when it was asked:

```console
$ probez session probez b96ebc15 --limit 3

  probez  ~/Dev/workspace/probez

  session b96ebc15  ·  5 tasks · 74 rounds · 11.2M in · 61.6K out · 11 hook answers · 15.4K chars · 2 tool errors · Oct 11 – Oct 13, 2026

  TASK         ROUNDS       IN     OUT     TIME  WORK       FROM     ASKED
  b96ebc15#1       13     1.1M   33.5K     5.2m  Recon 56%  df3a1c1  look at the probez app a…
  b96ebc15#2        4   519.7K    3.9K    44.7s  Recon 50%  df3a1c1  answers - Where should t…
  b96ebc15#3        3   407.7K     914    20.0s  Plan 50%   22601cf  just pulled and new layo…

  showing 3 of 5 tasks · 74 rounds, --limit 0 for all. `probez task b96ebc15#1` shows one in full
```

`tasks` is the same list across sessions, and takes `--session` to stay inside one:

```console
$ probez tasks probez --session b96ebc15 --limit 8

  probez  ~/Dev/workspace/probez

  TASK         ROUNDS       IN     OUT     TIME  WORK       FROM     ASKED
  b96ebc15#1       13     1.1M   33.5K     5.2m  Recon 56%  df3a1c1  look at the probez app a…
  b96ebc15#2        4   519.7K    3.9K    44.7s  Recon 50%  df3a1c1  answers - Where should t…
  b96ebc15#3        3   407.7K     914    20.0s  Plan 50%   22601cf  just pulled and new layo…
  b96ebc15#4       52     8.8M   22.9K     4.3m  Recon 66%  22601cf  i would like to create a…
  b96ebc15#5        2   391.9K     488     7.0s  Deliv 100% a6a2090  npmjs login then publish…

  5 tasks. `probez task <id>` shows one in full
```

**`FROM` is where the task began, not what it produced.** Tasks 1 and 2 both start from `df3a1c1`,
so those two asks were made against the same tree; the hash then moves, which is the work landing
in between — task 3 opens with "just pulled". It is read from git's HEAD reflog when the project is collected,
and it is blank for a project that is not a checkout.

A reflog only reaches so far — git expires it at 90 days, and a fresh clone arrives holding a single
line — so for a task older than that, probez reads the commit history behind it instead, and takes
the newest commit that had been made by the time the task was asked. That second answer is an
inference rather than a record, and it is the one case where `probez` runs `git` rather than reading
a file. It runs only where it can add something: a reflog that still holds the repository's first
commit covers every moment that repository has existed, and nothing else is consulted for one.

And what the work actually was:

```console
$ probez analyze probez

  probez  ~/Dev/workspace/probez

  WORK                  ROUNDS    SHARE   TOKENS      COST  ERRORS      TIME      OUT
  Planning                13.2     4.9%     8.1%     $0.59     1.0     13.8s     4.7K
    read                  10.2     3.9%     6.6%     $0.46     1.0      7.7s     3.4K
    clarify                3.0     1.1%     1.5%     $0.13       ·      6.2s     1.3K
  Reconstruction           101    58.2%    57.0%     $6.92     7.0      1.5m    36.4K
    locate                51.4    25.5%    29.2%     $3.04     4.0     53.9s    19.5K
    read                  27.6    15.1%    13.5%     $1.79       ·     14.2s     9.5K
    inspect               14.7    11.8%    10.6%     $1.41     3.0     15.1s     5.1K
    graph                  7.3     5.7%     3.6%     $0.68       ·      5.5s     2.4K
  Implementation          11.6     9.4%     7.1%     $1.12       ·      4.1m    34.8K
    modify                10.6     4.8%     6.5%     $0.57       ·     56.2s    10.7K
    create                 1.0     4.6%     0.6%     $0.55       ·      3.1m    24.1K
  Testing                 10.1     3.5%     6.3%     $0.42     1.0      9.8s     4.2K
    run                    8.6     3.0%     5.3%     $0.35     1.0      7.6s     3.6K
    test                   1.4     0.5%     1.0%     $0.06       ·      2.1s      669
  Documentation            5.5     2.5%     4.3%     $0.30       ·     29.5s     4.6K
    system                 3.7     1.9%     3.1%     $0.22       ·     25.3s     3.8K
    change                 1.8     0.6%     1.2%     $0.07       ·      4.2s      814
  Delivery                23.1    14.5%    13.0%     $1.72     1.0     22.1s     7.0K
    branch                 8.0     3.3%     3.1%     $0.39       ·      3.4s     1.4K
    publish                6.5     5.6%     3.6%     $0.67     1.0      5.0s     1.6K
    build                  4.6     4.0%     3.3%     $0.48       ·      8.1s     1.9K
    commit                 4.0     1.5%     3.0%     $0.18       ·      5.6s     2.1K
  Environment              2.5     0.7%     1.4%     $0.08     1.0      2.3s      733
    env                    1.3     0.3%     0.7%     $0.04       ·     904ms      284
    deps                   1.1     0.3%     0.6%     $0.04     1.0      1.4s      450
  Unclassified             6.9     6.4%     2.9%     $0.76     1.0      6.7s     2.9K
    unknown                6.9     6.4%     2.9%     $0.76     1.0      6.7s     2.9K

  174 rounds did something a tool can see, out of 198. Share is of the $11.89 they cost. Tokens is of the 20.1M they moved
  24 rounds of prose only (12.1%) · 4.0% unclassified · 70.9% of work has a known target
  2.3M tokens sit outside Tokens: prose-only rounds
  Unclassified is mostly probez, Artifact, Skill. --unclassified lists it
  40.9% of the finding was inside 7 trails, 2 of which ended in a change
  The deepest went 4 hops from a probe: `probez trail 1b8ea982#1.0`
```

Most of what the agent spent building probez went on finding its way back around probez:
Reconstruction is 58% of the bill, Implementation under a tenth.

**Share is of money; Tokens is of volume.** `ROUNDS` says how much of the work a category was;
`SHARE` says how much of the bill; `TOKENS` says how much of the input+output. Cost is worked out
per round from its own model's rates, then split across that round's work. The last lines are part
of the answer: rounds of pure prose, tools with no entry in the table, models with no rate, and
rounds with no usage recorded sit outside those shares, and are reported rather than guessed at.

Where *nothing* is priced there is no bill to divide — a Cursor transcript records no token counts at
all — so `SHARE` falls back to the share of the rounds and the coverage line says which of the two
you are reading. Set a rate under Settings and it goes back to being a share of money.

## Search: one query over everything

Every table above answers one question through a fixed hole — one flag per field, and no way to
combine two of them. `probez find` is the other direction: one grammar over the whole record, so a
question that crosses two levels can be written down.

Bare words are free text, over the prompts, the prose, what hooks added, the commands and the paths.
A `key:value` filters, `-` negates, one after another means and, `OR` is the other one, and brackets
regroup.

```console
$ probez find 'category:reconstruction cost:>0.20 -tool:Read' probez

  probez  ~/Dev/workspace/probez

  8 rounds · $3.33 · 4.0% of rounds · 25.9% of cost · 6 sessions · 89% reconstruction

  ROUND           WORK                COST     TIME         WHEN  SAYS
  1b8ea982#1.0    Reconstruction     $0.29     1.4s  17 days ago  Suggest a fix for the finding F36 **No …
  a7c3b2f4#1.0    Reconstruction     $0.27     1.6s  20 days ago  Suggest a fix for the finding F21 **Ove…
  5c6e8215#1.0    Reconstruction     $0.28     1.5s  20 days ago  Suggest a fix for the finding F3 **Logs…
  934cea53#1.0    Reconstruction     $0.23     1.2s  21 days ago  Suggest a fix for the finding F1 **Save…
  276c23b3#1.0    Reconstruction     $0.24    832ms  22 days ago  install the latest (0.8.0) problez-cli …
  b96ebc15#4.20   Reconstruction     $0.92     1.6s  22 days ago  i would like to create a major release
  b96ebc15#3.17   Reconstruction     $0.88     1.2s  24 days ago  just pulled and new layout - how do i r…
  b96ebc15#1.0    Reconstruction     $0.24     1.6s  24 days ago  look at the probez app and suggest a be…

  8 rounds
```

**The first line is a share, not a count.** Eight rounds is a number; a quarter of what this
project cost is a finding — and most of those rounds are the first of their session, the agent
orienting itself before it could do what it was asked. A query does not filter a listing, it re-scopes the profile — the same idea as pprof's
`-focus`, and the reason the totals, the concentration and the distribution come before any row of
it.

`--in` says what the matched rounds are then counted as. A session, task or project matches when a
round inside it does, and the row reports the rounds that matched with the size of the whole thing
beside them, so a task that spent eight of its thirty-six rounds on what was asked for reads as
eight:

```console
$ probez find '(tool:Edit OR tool:Write) in:tasks sort:cost' probez --limit 5

  probez  ~/Dev/workspace/probez

  14 rounds · $1.25 · 7.1% of rounds · 9.7% of cost · 2 sessions · 49% implementation

  TASK         ROUNDS    OF       COST  ASKED
  b96ebc15#1        1    13      $0.55  look at the probez app and suggest a better, cleaner…
  276c23b3#3        8    36      $0.38  yes, fix clear --all
  b96ebc15#4        3    52      $0.19  i would like to create a major release
  b96ebc15#2        1     4      $0.09  answers - Where should the app open? Overview. Findi…
  276c23b3#5        1    12      $0.05  release 0.8.1

  5 tasks
```

`--all` searches every project in the store rather than one. `sort:` puts the big end of a magnitude
first, `limit:` and `in:` can be written into the query instead of passed as flags, and `--json`
carries the whole result — totals, share, distribution and rows.

**A half-typed query is read the same way a finished one is.** What cannot be read yet is said,
under the part of the query it is about, and everything else still runs; a value that is merely
missing narrows nothing rather than blanking the list. `--plan` prints that reading on its own,
which is a way to find out what probez made of a query without it going near a store:

```console
$ probez find 'cost:> categoy:test' --plan

  cost:> categoy:test
  ^^^^^^
  `cost:` needs a value
         ^^^^^^^^^^^^
  there is no `categoy:` field, so this is being searched for as text — did you mean category:?


  read as   categoy:test
  counting  rounds
  fields    ·
  sort      newest first
  limit     50
```

`probez --help` lists every field a query can name, with what each one reads. The filters on
`rounds` are the same language underneath — `--tool Bash` is `tool:Bash`, `--source cursor` is
`source:cursor`, down to the comparison — so the two cannot come to disagree about what a tool name
is or how a command is matched. `source:claude` matches persisted `claude-code`.

**Free text matches a word, or the start of one.** `tok` finds `tokens`; `oken` does not, and
`"npm test"` does not find `pnpm test`. That boundary is what makes the search fast enough to be
worth having: `collect` and `analyze` write a compact index beside the rounds — about a fifth of
their size — holding every field a query can name, so a query is answered from its columns and only
the rounds that actually matched are ever read off disk. On a 93 MB store of 48,000 rounds that is
the difference between 300 ms and 1.4 s across every project at once, and between 60 ms and 260 ms
within one.

The index is derived data in the strict sense: deleting it costs speed and nothing else. A project
that has not been collected since it existed, or whose rounds have moved underneath it, is read in
full and the footer says how many were — since being told is the only way to tell a quick search
from a slow one. `find` itself never writes one; reading writes nothing, here as everywhere.

## Errors: what actually went wrong, and what only looked like it

The harness sets one flag on a failed call, and one flag is the wrong shape for the question. It
fires for a `grep` that matched nothing, for a suite that failed, for an `Edit` whose anchor had
moved, for a plan you rejected, and for an MCP server that was not running. Those are five different
facts and only one of them is a mistake anyone can act on. Counted together they produce an error
rate that cannot come down, because most of what it counts was never wrong.

So every failed call carries a **kind**, read once from the result body at collection and stored as
one word. `error:` filters on it:

| Kind | What it is |
| --- | --- |
| `harness` | the agent misused the tool: an unread file written to, an edit anchor that had moved, a bad argument |
| `exit` | a command the agent ran exited non-zero |
| `limit` | the call hit a tool ceiling: a file too large to return, a `Read` aimed at a directory |
| `schema` | the model's structured output did not satisfy its schema |
| `remote` | an MCP server, a browser or a network call failed |
| `nomatch` | a search or comparison found nothing — an answer, not a failure |
| `denied` | you declined the call, or a permission rule or a hook did |
| `other` | flagged, and not recognised as any of these |

`nomatch` and `denied` are not faults, and are counted apart from the failures everywhere — as
`NOFAULT` in the tools table, as `is:benign` in a query, and outside `errors:` and `is:error`
entirely:

```console
$ probez tools probez --limit 3

  probez  ~/Dev/workspace/probez

  TOOL                 CALLS  ERRORS  NOFAULT    RESULT      TIME
  Bash                   159       6       ·    325.7K     16.6m
    grep                  90       1       ·    174.0K      8.9m
    cd                    76       4       ·    157.9K      3.9m
    head                  73       3       ·    160.2K      5.5m
      … 63 more, --limit 0 for all
  Edit                    28       ·       ·      3.0K      7.1m
  Read                     4       ·       ·      1.3M     56.4s
  Artifact                 3       ·       ·     38.4K      3.1s
  AskUserQuestion          3       ·       ·       839     18.0s
  Glob                     1       ·       ·        36      2.2s
  Skill                    1       ·       ·        20      69ms
  Write                    1       ·       ·       224      71ms

  8 tools · 200 calls · 6 errors
  66 commands under Bash. A call that ran several is counted for each
```

These sessions happen to hold no no-fault calls, so `NOFAULT` is empty here and the footer says
nothing about it. Where there are some, the footer counts them on a line of their own, and the
clearest case is usually `ExitPlanMode`: a plan you turned down is flagged by the harness exactly
as a failure is, and counted as one it reads as a tool failing every time you said no.

The kind worth chasing is `harness`, because every one of them is a protocol mistake with a fix —
`probez find "error:harness" --all` is the list. `exit` is the agent's shell reporting on the world
and mostly says what the repository was doing, not what the agent did wrong.

**What this cannot see.** Cursor records a tool result as a name and nothing else — no body, no
status, no flag — so every error question comes back empty for a Cursor session rather than wrong.
That is not "no errors"; it is "not recorded", and on a store with Cursor sessions in it that can be
a third of every round. Codex records an exit code and is read the same way Claude Code is.

## Trails: how the agent found its way around

An agent that does not know a repository finds its way around it. It lists the tree, opens what the
listing named, greps for a word, reads the lines the grep hit. Every one of those calls is
Reconstruction, and a tally of Reconstruction cannot tell five hops of one search from five unrelated
file opens. A **trail** is that search:

```console
$ probez trails probez --deep --limit 8

  probez  ~/Dev/workspace/probez

  TRAIL           STEPS  DEPTH  WIDE  PATHS  ROOT     OUTCOME        IN    TIME
  1b8ea982#1.0        5      4     2      9  probe    abandoned  267.5K    4.6s
  1b8ea982#2.7        3      3     1      8  probe    test       167.2K    4.3s
  1b8ea982#3.12       3      3     1      4  probe    abandoned  222.2K    2.4s
  276c23b3#2.5        4      2     3      2  probe    edit       294.1K    1.5s
  276c23b3#3.19       8      5     3      9  doc      edit       804.7K    3.2s
  276c23b3#3.23       8      4     4      6  probe    edit       744.3K    3.0s
  276c23b3#5.60       3      3     1      5  doc      edit       408.8K    2.6s
  934cea53#1.0        4      3     2      7  path     abandoned  164.9K    2.7s

  showing 8 of 12 trails, --limit 0 for all · 12 proven from result bodies
  `probez trail <id>` draws one of them, hop by hop.
```

`DEPTH` is how far the search went and `WIDE` how far it fanned from a single call — a listing whose
output feeds five reads is wide and shallow, a chain of follows is deep and narrow. `ROOT` is what it
started from and `OUTCOME` whether it ended in a change to somewhere it had been. A trail is named by
the round it starts at, and asking for any round it passed through finds it:

```console
$ probez trail probez '276c23b3#3.23' --deep

  trail 276c23b3#3.23 → 3.48 · 8 steps · proven
  depth 4 · breadth 4 · 6 paths · 1 revisited
  from a probe · edit src/result.ts · 744.3K in · 3.0K out · 3.0s

  ROUND   REACHED FOLLOWED                CALL
  3.23    dir     started here            .flowz/q callers planClear; .flowz/q callers ap…
  3.24    span    listed test/clear.te…     sed -n '1,90p;205,275p' test/clear.test.ts; s…
  3.25    span    listed src/cli.ts         sed -n '2085,2165p;2215,2260p' src/cli.ts
  3.26    span    listed src/store.ts       Read src/store.ts:1225-1239
  3.28    file    listed src/store.ts       grep -n "^import" src/store.ts | head -20
  3.29    span    narrow src/store.ts         sed -n '3,15p' src/store.ts
  3.47    span    narrow src/store.ts         sed -n '536,549p' src/store.ts; .flowz/q de…
  3.48    dir     listed src/result.ts          sed -n '1,181p' src/result.ts; ls ~/.prob…

  `probez round 3.23` shows any one of these calls in full.
```

`CALL` is what actually ran, indented by how deep into the walk it sits, and `FOLLOWED` is the
evidence for each hop. There are three kinds of evidence. `listed` means the path was in
the earlier call's own output, which is proof — and reading it needs the archived session, which is
what `--deep` is for. Without the flag a hop is inferred from what the calls asked for: `probe`, a
search for a word and then a file carrying it, and `narrow`, a file under a directory already
reached. Each trail says which kind it had, on the `proven`/`inferred` line.

The two readings are not two views of one answer. Against probez's own store the deep read finds
about half again as many steps, and it roots a trail further back — the same search the shallow read
names `1.5` is named `1.0` once the listing that started it becomes visible. It is not strictly a
superset either: a better-sourced hop can regroup a trail, and a fragment left under the three-call
floor stops being one.

## Questions: what it needed to know, and what that cost

A trail is a walk that went somewhere. Its edges exist only where a call *narrowed* — a smaller
scope, a file under a directory already reached — so a call that asks the same thing over again
narrows nothing, forms no edge, and joins no trail. In probez's own store a third of all finding is
exactly that, and a tenth of it reaches a trail. The trail keeps the productive hops and drops the
thrash, which is the wrong way round for anyone asking what navigation costs.

A **question** is the other reading of the same calls: one thing the agent needed to know, and every
call it spent finding out, whether or not any of them got anywhere.

```console
$ probez questions probez --min-calls 2 --limit 6

  probez  ~/Dev/workspace/probez

  QUESTION        CALLS  AGAIN  FETCH  GUESS  KIND          IN    TIME  ASKED ABOUT
  276c23b3#3.20      13      5     10      1  outline     1.2M    4.0s  clear planclear applyclear im…
  b96ebc15#4.41       8      0      2      4  flow        1.4M    2.1s  source control projects list …
  1b8ea982#2.7        4      0      1      3  covers    237.7K    4.6s  opencode need node skipped wa…
  b96ebc15#4.32       4      1      2      0  flow      621.2K    5.0s  opus tables
  276c23b3#2.6        3      2      2      0  outline   229.2K   513ms  —
  b96ebc15#1.1        3      0      2      0  outline   191.5K    1.7s  —

  showing 6 of 18 questions, --limit 0 for all
  67 asked in all · 110 calls · 1.64 per question · 18 took more than one
  AGAIN is the same words asked of the same places over again.
  KIND, in these rows:
    outline   what does this file declare
    flow      where does this value travel across layers
    covers    what constrains this — the tests that exercise it
  `probez question <id>` shows every call one of them took.
  `probez explain <id>` asks your own LLM what one of them was, in a sentence.
```

`CALLS` is what the question cost. `AGAIN` is the same words asked of the same places over again.
`FETCH` is calls that only turned a line number into a body — the second half of locate-then-fetch,
protocol overhead rather than thinking. `GUESS` is calls that named three or more different words at
once, which is an agent reaching for vocabulary it has not learned yet.

`KIND` is which question it was, decided by the first rule that reads the calls:

| kind | what it stands for |
| --- | --- |
| `define` | show me this symbol's body |
| `refs` | where is this used |
| `outline` | what does this file declare |
| `flow` | where does this value travel across layers |
| `touches` | every artifact naming a concept, code and prose alike |
| `covers` | what constrains this — the tests that exercise it |
| `other` | asked something no rule in the table reads |

The listing prints the ones it used under the table, a detail view glosses the one it is showing,
and `probez questions --help` carries the whole of it — a kind is one word, and one word never says
what it means. There is no `path` — how does A reach B — because no grep expresses that question, so
no reading of a grep can recover it.

A question is named by a round it was asked at, and asking for any round in it finds it:

```console
$ probez question probez 276c23b3#2.6

  question 276c23b3#2.6 → 2.11 · 3 calls · outline — what does this file declare
  asked about nothing by name
  1 place · 2 re-asked · 2 fetched a body · 229.2K in · 539 out · 513ms

  ROUND   REACHED ASKED                     CALL
  2.6     file    —                         probez clear --all --json 2>&1 | head -60; du…
  2.9     file    — ↺                       probez clear --all --yes 2>&1 | tail -5; echo…
  2.11    dir     — ↺                       cd ~/.probez && du -sh * | sort -h | tail; du…

  `probez round 2.6` shows any one of these calls in full.
```

`CALL` is the command itself, because a run of commands at one place is obvious as a column of
commands and merely plausible as a column of derived labels — the reason there is no separate
`WHERE`, too: a command names its own paths. The `↺` marks a call that asked what the question had
already asked. Three calls at one place, one thing wanted — what is left in the store — and two of
them asked it again, which is a shape that no trail records, because none of the three narrowed
anything for the next.

## Explain: the same question, read back by your own LLM

`KIND` is a rule, so it holds for six shapes and says `other` for everything else. `explain` is the
sentence instead — and it comes from a model you already have, not from probez.

Write the command in `~/.probez/reader.json`, or set it under **Settings** in the view:

```json
{ "command": ["claude", "-p"] }
```

`["ollama", "run", "llama3"]` works the same way, and so does anything else that reads a prompt on
stdin and prints an answer. Then ask about one question:

```console
$ probez explain probez 276c23b3#3.20

  question 276c23b3#3.20 → 3.48 · 13 calls · outline — what does this file declare
  asked about clear, planclear, applyclear, import
  read as  How does the `probez clear` command work, from the CLI handler through
           planClear/applyClear in the store, and what session data on disk does it actually
           remove?
           other, not outline · the agent looked up clearCommand/planClear, their callers
           and tests, then read store, viewdata, insights and result code and measured the
           size of a real sessions directory, which is a how-does-this-feature-work question
           rather than a single symbol, reference or coverage lookup · claude
  8 places · 5 re-asked · 10 fetched a body · 1 guessed at words · 1.2M in · 3.7K out · 4.0s

  ROUND   REACHED ASKED                     CALL
  3.20    dir     clear                     .flowz/q def clearCommand; .flowz/q def planC…
  3.21    span    —                         sed -n '1240,1440p' src/store.ts
  3.22    span    — ↺                       sed -n '160,246p' src/store.ts; sed -n '1130,…
  3.23    dir     planclear applyclear c…   .flowz/q callers planClear; .flowz/q callers …
  3.24    span    —                         sed -n '1,90p;205,275p' test/clear.test.ts; s…
  3.25    span    —                         sed -n '2085,2165p;2215,2260p' src/cli.ts
  3.26    span    — ↺                       Read src/store.ts:1225-1239
  3.28    file    import                    grep -n "^import" src/store.ts | head -20
  3.29    span    — ↺                       sed -n '3,15p' src/store.ts
  3.42    span    —                         sed -n '895,1073p' src/insights.ts
  3.43    span    — ↺                       sed -n '140,161p;700,748p' src/insights.ts
  3.47    span    — ↺                       sed -n '536,549p' src/store.ts; .flowz/q def …
  3.48    dir     —                         sed -n '1,181p' src/result.ts; ls ~/.probez/p…

  `probez round 3.20` shows any one of these calls in full.
```

The reading sits *beside* the measurement and never replaces it: the header still says `outline`,
because that is what the rule reads off these thirteen calls, and the model's `other` is printed as
a disagreement rather than as a correction. Nothing that comes back enters a share, a tally or a
filter — every number probez prints stays derivable from the rounds alone. The answer is kept beside
that project's rounds, so `probez question 276c23b3#3.20` shows it too and asking again runs
nothing; `--again` is what spends.

In the view it is a button on any question, and the sentence then fills the *asked about* column so
a table of them can be read at a glance. Beside it is **copy prompt**, which puts exactly what the
reader would be sent on the clipboard — the same text `--prompt` prints — so you can paste it into
a chat you already have open. It runs nothing and needs no reader, so it is there whether or not one
is configured.

What this costs is worth being exact about, because probez otherwise opens no connection to
anything:

- probez still opens no socket. It runs the command you named, as you, and whatever that command
  talks to it talks to with your credentials. probez holds no API key.
- The command is argv and never goes through a shell.
- It runs when you ask, on the question you asked about. Collecting, analyzing and browsing run
  nothing, and with no `reader.json` there is nothing probez can run at all.
- What is sent is that question's calls — the words searched for, the paths named, the command as it
  ran — and nothing else. No prompts you typed, no assistant text, no tool output.
  `probez explain <id> --prompt` prints exactly what would go and runs nothing, which is also how to
  use this without probez spawning anything; *copy prompt* in the view is the same text on the
  clipboard, to paste wherever you like.

Those calls are still your data, and a shell command can hold a path or a secret you typed. A hosted
model sends them off the machine; a local one does not. That choice is the command in the file.

Any single round opens in full, down to what each tool was given:

```console
$ probez round probez 276c23b3#5.65

  round 276c23b3#5.65 · main · opus-5-5
  140.9K in · 388 out · 1.3s · 0 thinking chars  (14% of context)
  2 new · 662 cached · 140.2K reused
  generated in 4.7s
  session 276c23b3-87b8-49df-a676-77675f581f08 · 2026-10-13T16:27:25.605Z · from 2f04b55

  assistant
    Step 4, verify: tests, no runtime dependencies, and the README examples.

  tools (1)
     1    Bash            21.7s  115 chars
       testing/test × config · reconstruction/locate × config · reconstruction/locate × co…
       command: npm test 2>&1 | grep -E '^# (tests|pass|fail)'; echo "deps:"; npm ls --omit=dev 2>&…
       description: Run tests, check runtime deps, look for a README check
       timeout: 600000
```

A session that filled its window carries the one discontinuity a session file does not announce by
ending. `/clear` starts a new session, so it needs no marking; an auto-compaction keeps the same id
and the same file, drops most of the context, and carries on. Every round says what share of its
model's window its input filled — `995.2K in · 4.6K out · 1.2m  (100% of context)` on the last round
before one — and the round after it opens on a rule naming what was dropped:
`── compacted (auto) · 1.0M → 21.0K · took 2.6m ──`. No block is pasted for it here because the
round after a compaction carries the whole continuation summary as its prompt, and printing one runs
to several hundred lines.
