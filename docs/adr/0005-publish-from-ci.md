# 0005. Publish releases from CI with provenance

- Status: Accepted
- Date: 2026-12-19

## Context

Up to 0.8.2, releases were published with `npm publish` from a maintainer's laptop. Five versions
were tagged and never published (0.3.1, 0.3.2, 0.5.1, 0.7.0, 0.7.3), three were published and
withdrawn (0.1.2 to 0.1.4), and only 0.8.2 had a GitHub Release. Nothing tied a published tarball
to the commit it was built from.

## Decision

A pushed tag `vX.Y.Z` runs `.github/workflows/release.yml`, which checks that the tag,
`package.json`, the lockfile and the changelog agree, runs the full test suite, publishes with
`npm publish --provenance` through npm trusted publishing (OIDC, no stored token), and opens a
GitHub Release from the changelog section. The doc-sync steps in CONTRIBUTING.md § Releasing stay
manual and come before the tag.

## Consequences

- Every version on npm links to the commit and workflow run that built it.
- A tag and a version cannot drift apart, since the workflow refuses to publish one that does.
- No npm token exists to leak.
- Publishing needs the trusted-publisher setting on npmjs.com, configured once by a package owner.

## Alternatives considered

- **release-please or changesets.** Not yet: both generate the changelog from commits or change
  files, and this changelog is written by hand. Worth revisiting if releases become more frequent.
