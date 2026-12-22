---
slice: storybook-story-tests
branch: feat/storybook-story-tests
pr: 0
repository: butshouldwe/cypher
created: '2026-12-22'
kind: feat
files:
  - .public-export-emails
  - AGENTS.md
  - apps/docs/.storybook/storybook.lock
  - apps/docs/package.json
  - apps/docs/src/AIWorkflow.mdx
  - apps/docs/vitest.config.ts
  - pnpm-lock.yaml
  - receipts/2026-12-22--storybook-story-tests.md
  - receipts/evidence/storybook-story-tests/plain-run.txt
  - receipts/evidence/storybook-story-tests/story-run.txt
depends_on: []
supersedes: []
gate_config: []
risk_surface:
  tier: execution-only
probes:
  - name: story-run
    run: 'cd apps/docs && VITEST_STORYBOOK=true node_modules/.bin/vitest run --reporter=tap-flat ../../packages/cypher/src/components/ui/hover-card.stories.tsx'
    transcript: receipts/evidence/storybook-story-tests/story-run.txt
  - name: plain-run
    run: '( set -o pipefail; cd apps/docs && env -u VITEST_STORYBOOK PLAYWRIGHT_BROWSERS_PATH=/nonexistent node_modules/.bin/vitest run --reporter=tap-flat | awk ''/^not ok /{print} /^(not )?ok /{n++} /^ok /{p++} END{print n+0 " tests, " p+0 " passed"}'' )'
    transcript: receipts/evidence/storybook-story-tests/plain-run.txt
---

## Interpretation

Target repository: `butshouldwe/cypher`. The Storybook MCP listed stories but
could not run them, because `apps/docs` had no Vitest project for the addon to
start. The goal is one local command that runs a story in Chromium, without
adding a browser to `pnpm test`.

## Decision

`apps/docs/vitest.config.ts` returns the Storybook browser project only when
`VITEST_STORYBOOK` is `true`, which the addon sets for its own runner. Any
other Vitest run keeps the default settings. A project that is always on was
rejected: `pnpm test` would then need Chromium on every machine.

The seven Storybook packages in `apps/docs` move to 11.0.7 together, and
`@vitest/browser-playwright` matches the installed Vitest 4.1.10. The other
workspaces stay on 11.0.1.

The new lockfile carries the npm deprecation notice for `glob` 13.0.6, which
includes its author's public address. `.public-export-emails` now allows the
domain `izs.me`. An entry for one address needs a folder scope, so it cannot
cover a file in the repository root.

## Invariants

Both probes run from the repository root after `pnpm install` and a build of
`packages/argus` and `packages/argus-base`. The first also needs the Chromium
that `AGENTS.md` step 6 installs.

- With `VITEST_STORYBOOK=true`, a story runs in Chromium and passes.
  probe: `cd apps/docs && VITEST_STORYBOOK=true node_modules/.bin/vitest run --reporter=tap-flat ../../packages/cypher/src/components/ui/hover-card.stories.tsx`
- Without it, the docs tests pass on a machine that has no browser.
  probe: `cd apps/docs && env -u VITEST_STORYBOOK PLAYWRIGHT_BROWSERS_PATH=/nonexistent node_modules/.bin/vitest run`

## Verification

- `receipts/evidence/storybook-story-tests/story-run.txt`: the hover card story
  passed, exit 0. The same command with an empty browser folder exits 1 and
  asks for a browser install, so the story does run in a real browser.
- `receipts/evidence/storybook-story-tests/plain-run.txt`: 81 tests, 81 passed,
  exit 0, with no browser available.
- `packages/cypher/src/components/ui/hover-card.stories.tsx` through the MCP
  `test-run` tool: one pass and no accessibility violations. A deliberately
  wrong assertion failed and named the story. Removing it passed again.
- `package.json` script `pnpm test`: 212 files and 2,973 tests, the same list
  as `main`.
- `docs/VISUAL-CHECK.md` check: 570 comparisons across 10 themes, zero changed
  pixels.

## Accepted risks

- Cypher maintainers: 38 of the 621 stories fail in a full Chromium run. 27 of
  them come from one `process.env` reference in `living-mark.tsx`. This change
  makes those failures visible locally and does not fix them.
- Cypher maintainers: CI does not run the story tests yet, so a broken story
  does not block a pull request. A follow-up adds that job.
- Cypher maintainers: the public export check now accepts any `izs.me` address
  in the repository. It fails on an unused entry, so the line must go when
  `glob` leaves the lockfile.

## Confidence

The evidence covers one story from start to finish, the unchanged default test
run and the screenshots. It does not show that every story passes in Chromium;
the accepted risks give the count that does not.

## Reviewer Guidance

Please check the `VITEST_STORYBOOK` condition in `apps/docs/vitest.config.ts`.
It is the only thing that keeps a browser out of `pnpm test`. The rest is
version changes, the generated lock files and two documentation edits.
