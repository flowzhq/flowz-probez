[README](../README.md) · [Sources](sources.md) · [The view](view.md) · [The CLI](cli.md) · [Your data](data.md) · [Security model](security-model.md) · [Decisions](adr/README.md)

# The view

`probez view` opens a local profiler in your browser. It listens on `127.0.0.1` with a token that
is new on every run.

People open it for one of two reasons — *where did the money go* and *why did this one cost so much*
— so the menu down the left is those two sections. **Insights** answers across the whole store:
**Overview** (spend, input, cache share and cost per task, each against the period before; spend by
day and by model; the work it went on; the top findings), **Spend** (cost over time split by project,
model, agent or kind of work, with the same split ranked underneath), **Tokens & cache** (how much
input was fresh, what it cost, and what the same tokens would have cost as cache reads) and
**Context** (peak occupancy by day, the tasks that went over the line, and every compaction).
**Investigate** is the lists: **Findings**, **Projects**, **Sessions** and **Explorer**, the query
page below — and, under `probez view --debug`, **Questions** and **Trails**, which are slow to read
on a large store and so left out otherwise. Import and Settings sit at the foot of the menu, beside
when the store was last synced.

<p align="center">
  <img src="./view-overview.png" alt="probez view: the Overview, with spend against the period before, spend by day and by model, and the top findings" width="900">
</p>

**One scope, everywhere.** The bar across the top holds a time range (7, 30 or 90 days, or all
time), an agent and a project, and they live in the URL — a link you send opens on the same thirty
days of the same agent. Every Insights chart and Investigate list under it is drawn from the same
rounds, so a bar on one page and a row count on another agree. On a project and the pages under it
the bar is the agent alone, since the page is already one project.

**Every number opens a list.** A day on a chart, a model, a kind of work, a row of the Spend table or
a finding lands on Sessions (or Questions, or Trails) filtered to it, with the filter shown as a chip
you can remove. Sessions is every session in the scope across every project, costliest first, with
its subagents folded under it; clicking a row opens a **drawer** with its facts, a thumbnail of its
trace, its work as a share of cost and its costliest questions, without leaving the list. *Open trace*
is the step that leaves. A project row opens the same kind of drawer — spend by day, work by cost,
models, costliest sessions. Every list has **Open in Explorer**, which hands its scope and filters
over as the query that asks the same thing; its title shows the query, and says so when a filter
has no field to carry it. Tables lead with cost; the cache-write columns are one click away under
**Token detail**, and the choice is remembered.

<p align="center">
  <img src="./view-sessions.png" alt="probez view: every session across the store, costliest first, with one open in the drawer" width="900">
</p>

**Findings** ranks what probez already measures by what it cost: sessions that spent over 40% of
their cost on reconstruction, tasks whose context went over 80% of the window, questions asked again,
trails that changed nothing, failed tool calls, and rounds on a model with no rate. Severity is a
finding's cost as a share of the spend in scope — high from 5%, medium from 1% — and each names the
line it was drawn at. The two lines are yours: **Settings › Findings**, stored in
`~/.probez/findings.json` beside the rates.

<p align="center">
  <img src="./view-findings.png" alt="probez view: findings ranked by what they cost, each with the line it was drawn at" width="900">
</p>

Below the lists, the levels are as they were: a project, then a session, then a task, down to a
single tool call. Opening a session or a task folds the menu to its icons, so the trace gets the
width.

**Search** — one query bar, on every page. `/` or ⌘K focuses it; it completes fields from the same
table the parser validates against, and their values from what the store actually holds, with the
count beside each. What comes back leads with the share rather than the row count: 56 rounds is a
number, 8.1% of what this project cost is a finding. The tabs say what the matched rounds are then
counted as — a session matches when a round inside it does, and the row reports the rounds that
matched with the size of the whole session beside them.

<p align="center">
  <img src="./view-search.png" alt="probez view: a query, its share of the project, and the sessions it is concentrated in" width="900">
</p>

Clicking a round opens its task with the query still in the URL, so the trace arrives with the
rounds that matched lit and the rest of the task drawn around them — the point being *where in the
task* the matches fall, which a filtered list cannot show. The bar starts scoped to whatever page
you were on; the chip beside the query is what widens it to the whole store. The Agent chip in the
scope bar filters the page you are on — same project, that agent's sessions; on Explorer it writes
`source:` into the query. Typing `source:claude` (or cursor, codex, or copilot) in the query bar is
still a search. Neither changes what Sync collects.

**A project** — where its work went, what each kind of work cost, and the sessions it happened in.
The list under it is three tabs: *sessions*, each row carrying the whole spread of its work as a bar
rather than the name of its largest slice; *trails*, every trail the project made through itself; and
*questions*, everything it needed to know and what each answer cost. Either kind of row opens the
task it happened in, with the trail or the question already open on the round it started at.

<p align="center">
  <img src="./view-project.png" alt="probez view: a project, its work profile and its sessions" width="900">
</p>

**A session** — the trace. Two rows over one axis: the phases the agent moved through, and the
rounds themselves, each stacked by the work it did. Click a round to open it in full — what it was
asked, what it said, and every tool call marked with the work it was counted as; the arrow keys walk
to the next. Opening a call shows the arguments it was given; a shell call shows them as its
description and a line per command it chained, cut where a `;` (or a line break) ends one and
keeping the `;` at the end of its line; a pipe, `&&` or `||` keeps its commands together on one line,
and copying the rows gives back a command line you can paste. **input** switches back to the
arguments as recorded. **Show result** reads what came back out of the archived session — fetched
when you ask for it, not when the page loads. What a Claude Code hook added is shown where the model
read it, folded under its event and size: a session-start or prompt hook's answer under **Asked**, a
tool hook's under the call it was about — listed under the call whether or not it is open — and the
round counts the answers it read beside its tokens. A session-start answer says why the hook ran,
since it runs again after each compaction, and a call a hook refused is marked `blocked by hook`.
A round
also says how full the model's context window its input was — green to 20%, amber to 80%, red above
it — and a round that followed an auto-compaction is drawn under a rule saying what was dropped and
how long it took.

<p align="center">
  <img src="./view-session.png" alt="probez view: a session trace and its work profile" width="900">
</p>

A task's trace has a third row between the two, when the task made any: brackets over the rounds
they touched, drawing either the **trails** or the **questions** — a toggle beside the axis, when
there is both to see. Neither is a stretch of rounds. A trail is what the evidence connects, so a
search interrupted by an edit and resumed four rounds later is still one search; a question is what
chased one word, so a grep run for the sixth time is still that question. The phase ribbon can show
neither. Hover a bracket for what it did and what it cost, click it to light up the rounds it
touched, and read it call by call underneath.

One lane and not two, because the two readings cover much the same rounds and stacking them would
put two near-identical bars over one strip. Hatching means the same thing in both — part of this
went nowhere: a trail that changed nothing, a question part of which was asking again. A question
answered in one call is a point rather than a span, so it gets no bracket; the note under the trace
says how many are not drawn.

Under the trace, **what it needed to know**: the same calls read the other way. A trail is what
followed something; a question is what was being asked, including the asking that got nowhere — and
since a trail's hops exist only where a call narrowed, a call that asks the same thing over again
appears in no trail at all. Clicking a question lights the rounds it touched and lists every call it
took, with `↺` against the ones that asked what had already been asked. Questions answered in a
single call are counted under the table rather than listed in it. **Explain** on any one of them
hands its calls to your own LLM and puts back the sentence it was after, beside the measured kind
rather than over it; from then on the table shows the sentence in place of the search terms. See
`probez questions` and `probez explain` below.

Three things worth knowing:

- **The axis is round index, with time as a toggle.** On a time axis the slowest round dwarfs the
  rest, so most collapse into slivers you cannot click. `working` is the time the model spent
  generating; `elapsed` adds the tools it waited on and the turns it waited on you.
- **Phases are smoothed over five rounds**, and the page says so. The raw per-round category gives
  a band every round or two, which is a barcode rather than a story. Every cell still shows what
  its own round actually was.
- **Rounds no tool saw are drawn hatched**, not dropped. They carry no label and sit outside every
  share, but a timeline missing 5% of its rounds would lie about how long the task took.

**What this machine calls things.** probez classifies a command by name, and it only ever sees the
last part of a path — a repository's own `bin/check` arrives as `check`. A name that generic cannot go in
the table probez ships, where it would relabel an unrelated `check` on somebody else's machine, so
Settings has a list of the commands *this store has run and nothing has classified*, most-used
first, and a kind to give each. It is stored in `~/.probez/commands.json` and read over the shipped
table, so it can correct a name as well as add one. Anything left unnamed stays unclassified, which
is reported rather than guessed at.

**Settings** is five tabs: Pricing, Commands, Findings, Reader and Data. **Pricing** holds the token rates every cost is computed from — one row per model, five rates
each, at published list prices and yours to change. Stored in `~/.probez/pricing.json`, owner-only,
and read *over* the shipped table rather than instead of it: correcting one rate leaves the rest
free to move when a later probez ships a new model, while a row you empty stays empty. A model id
matches past a dated suffix, so a rate against `claude-haiku-4-5` also covers the
`claude-haiku-4-5-20251001` rounds Claude Code actually records — and no further than that, so a
model nothing has priced is reported as unpriced instead of billed at a lookalike's rate.
Under them sits the **reader**: the command *explain* runs, and the only program probez starts at
your direction. It is argv and not a shell line, it runs only when you press explain on one question,
and leaving it blank leaves probez with nothing it could run. One other program
probez starts, and it is not one you configure: `git log`, during collection, in a project whose
reflog cannot say what a task began from — read-only and local, described under
[Privacy](../README.md#privacy).

At the bottom, behind its own heading, is the **danger zone**: the two operations that remove more
than one project. *Trim old history* takes every session older than a window you pick, and the
archived transcripts beside them; *clear the whole store* takes every project. Neither acts on its
first press — both show what would go, the largest projects named rather than only counted, in a
panel you have to open. Your rates and your reader are settings rather than projects and stay.

The **projects list** is ordered newest-activity-first, and its **Project**, **Last activity** and
**Updated** headings sort it. The last two are different questions and both are on the page: *Last
activity* is when the most recent round in a project ran, and *Updated* is when probez last went and
looked — collected here, or imported from a file. Sorting by *Updated* is how you find the projects
you have not synced lately, which is not a thing the work dates can tell you. A project with no date
sorts last whichever way the arrow points, since an unknown date is not an old one.

Its **Work** column is the same pair the project page draws, at row size: the bar is the mix of work
by rounds, and under it is the largest of those with what that work cost — the number the project
page shows in its *Share* column, so the two say the same thing about the same project. A project
none of whose models has a rate has no money to divide; its share is of the rounds instead, and the
row says so rather than letting one figure stand for two different denominators. Between the two
there is a project where *most* of the work is unpriced — an imported store where half the rounds
recorded no model, say. A share of money is still the better answer there, but it is an answer
about the priced half, so the row and the project page's *Share* heading both carry a mark saying
how many rounds the money covers.

Each project carries a **⋮** menu, on its own page and on every row of the projects list. *Sync*
runs `collect` then `analyze` for that project, and is on a session page too, beside the header — a
run you are still reading is where you notice the agent has kept working, and there is no smaller
sync to offer there, since an agent writes its log per project and `collect` reads all of it.
*Rename* gives it a name of your own — a label, on this machine, that the CLI answers to as well;
nothing moves, since a project's directory in the store is a hash of the path an agent ran in, and
clearing the field puts the derived name back.
*Export* hands its rounds or a full bundle to your browser to save, and *Darken the export* above
those two decides what either one writes — on, the prompts and paths go out replaced and the figures
go out whole, which is what makes a project safe to send to somebody outside the work. It changes
the file and only the file; the screen goes on showing your own work in full, which is what it is
for. Both export rows read *darkened* while it is on, so a toggle whose effect lands in a file you
have not written yet still shows you something. *Delete*
removes the project and
everything probez recorded for it, after asking; the agent's own session files are not touched, so a
collected project comes back with `probez collect` minus whatever the agent has since pruned, and an
imported one does not come back at all. **Import** on the projects page reads a file someone sent
you — which is also why the view opens on an empty store, and why a project that arrived that way is
marked `imported` in the list, and `darkened` beside it when it came in redacted.

*Merge from another computer* is for the same project worked on from two machines. Export it on one
(either format), pick the file from the menu on the other, and its rounds join the ones collected
there, read as one project. Every export names its rounds for whoever made it — **Settings › Data ›
Who you are**, or git's `user.name` until you set one — so once a store holds more than one person's
work the scope bar has a **Committer** chip, and every chart can show yours, theirs or both. Merging
the same file again changes nothing; a newer one brings what is new.
