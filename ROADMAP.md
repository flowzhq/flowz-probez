# Roadmap

What we are working on, in order. Each line is an issue; the issue holds the detail and the
discussion, and this page is only the order. It changes when priorities do, and the commit history
of this file is the record of that.

Want to help? Anything labelled
[`good first issue`](https://github.com/flowzhq/flowz-probez/labels/good%20first%20issue) is
scoped to be picked up without context. Ideas go to
[Discussions](https://github.com/flowzhq/flowz-probez/discussions) first.

## Now: 0.9.0

- [`find` prints round ids that cannot be typed back](https://github.com/flowzhq/flowz-probez/issues/60)
- [A renamed checkout splits one project in two](https://github.com/flowzhq/flowz-probez/issues/61)
- [Retake the view screenshots for the 0.9 UI](https://github.com/flowzhq/flowz-probez/issues/62)
- [Turn on npm trusted publishing for release.yml](https://github.com/flowzhq/flowz-probez/issues/63)
- [Decide the npm package name: `probez` or `probez-cli`](https://github.com/flowzhq/flowz-probez/issues/64)
- [Backfill GitHub Releases for 0.8.0 and 0.8.1](https://github.com/flowzhq/flowz-probez/issues/65)

## Next

- [Measurement methodology page](https://github.com/flowzhq/flowz-probez/issues/66)
- [A stability contract and a versioned schema for the round record](https://github.com/flowzhq/flowz-probez/issues/67)
- [Test the privacy claims at runtime, not only by grep](https://github.com/flowzhq/flowz-probez/issues/68)
- [Check every `$ probez …` example in the docs against real output](https://github.com/flowzhq/flowz-probez/issues/69)
- [Generate the `HELP` string from command metadata](https://github.com/flowzhq/flowz-probez/issues/70)

## Later

- [Split `src/cli.ts` into one module per command](https://github.com/flowzhq/flowz-probez/issues/71)
- [Group the per-agent readers under `src/sources/`](https://github.com/flowzhq/flowz-probez/issues/72)
- [Add a formatter and linter, checked in CI](https://github.com/flowzhq/flowz-probez/issues/73)
- [`npm run test:cli` without the Vite build](https://github.com/flowzhq/flowz-probez/issues/74)
- [Split the view bundle and set a size budget](https://github.com/flowzhq/flowz-probez/issues/75)

## Not planned

These are decisions, not gaps. See [docs/adr](docs/adr/README.md).

- Telemetry, accounts or any upload path ([0002](docs/adr/0002-no-outbound-network.md)).
- Runtime dependencies ([0001](docs/adr/0001-zero-runtime-dependencies.md)).
- A hosted or team server. Sharing is an export file you send
  ([docs/data.md](docs/data.md#sharing-a-project)).
