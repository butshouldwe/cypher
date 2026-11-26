---
slice: local-visual-check
pr: 0
repository: butshouldwe/cypher
created: 2026-11-26
files:
  - AGENTS.md
  - apps/docs/package.json
  - apps/docs/visual/cli.mjs
  - apps/docs/visual/compare.browser.mjs
  - apps/docs/visual/core.check.mjs
  - apps/docs/visual/core.mjs
  - apps/docs/visual/run.mjs
  - apps/docs/visual/vitest.config.mjs
  - docs/VISUAL-CHECK.md
  - package.json
  - pnpm-lock.yaml
  - receipts/2026-11-26--local-visual-check.md
  - receipts/evidence/local-visual-check/cold.txt
  - receipts/evidence/local-visual-check/logic.txt
  - receipts/evidence/local-visual-check/no-op.txt
  - receipts/evidence/local-visual-check/reverted.txt
  - receipts/evidence/local-visual-check/warm.txt
gate_config: []
depends_on: []
supersedes: []
probes:
  - name: logic
    run: node --test apps/docs/visual/core.check.mjs
    transcript: receipts/evidence/local-visual-check/logic.txt
---

## Interpretation

The local check detects screenshot changes before a push without using Chromatic
quota or making a second approved baseline. It compares the exact Git base and
head with one installed Chromium and reuses base images when the browser, fonts
and settings match. Contributor hooks, CI and the default MCP port do not change.

## Decision

The Storybook tool `stories changed`, attached to the exact-port dev server,
resolves transitive story dependencies. Prepared stories supply effective
Chromatic eligibility and toolbar themes. Unknown, shared or removed inputs
use the entire eligible inventory. A dedicated Vitest browser-mode project
captures the actual dev preview, not recomposed stories in a second Vite app.
Cache and report files live outside the checkout. Any changed RGBA pixel, image
size change, or added/removed capture blocks the command.

## Invariants

- Prose, declaration and test paths do not start a browser; runtime inputs can.
  The capture set includes eligible affected stories from both revisions. The
  base cache key changes whenever its base, browser or font digest changes.
  probe: `node --test apps/docs/visual/core.check.mjs`

## Verification

- `receipts/evidence/local-visual-check/cold.txt` reads the JSON and verifies all
  three PNGs exist for the Core Status Indicators case. The cold command exited
  1 in 216.572 seconds. It compared 100 renders across 10 affected stories and
  10 themes out of 57 eligible stories. The canary was a one-CSS-pixel translation
  of the Badge root; the Status Indicators Core capture changed 35,289 pixels.
- `receipts/evidence/local-visual-check/warm.txt` checks the same canary. The
  command exited 1 in 110 seconds and rendered zero base images. The canary
  stayed below the five-minute fallback threshold. To replay, commit a Badge
  root style of `translate: '1px'` in a disposable branch and compare it to its
  immediate parent twice with the same cache directory.
- `receipts/evidence/local-visual-check/no-op.txt` is a docs-only commit compared
  to its parent. `receipts/evidence/local-visual-check/reverted.txt` compares
  the reverted canary to the unmodified revision. Both passed with empty scope.
- `receipts/evidence/local-visual-check/logic.txt` tests independent changes to
  base SHA, Chromium build string and the installed-font digest.
- The Core Status Indicators diff image was inspected; the highlights followed
  the Badge rows, not the other specimens. PNGs are kept in the local report,
  not committed.

## Accepted risks

- Maintainer: the local dev render is not Chromatic. A story with a JS animation
  or a changing remote asset may produce a real pixel mismatch on unchanged
  source. Investigate rather than increasing the threshold. Timing was measured
  for the one-component canary, not the full inventory fallback.
- Maintainer: Storybook’s prepared-story store is version-sensitive. A missing
  store or malformed tool response fails the check; confirm the 57-story
  inventory when upgrading Storybook. The browser supplies the development
  value for bracket-form `NODE_ENV` reads that are not replaced by Vite dev.

## Confidence

The canary established discovery through a component’s family stories, one-pixel
sensitivity, and reuse of the base images. The no-op and revert established that
an unchanged visual input tree does not consume browser work. Chromatic retains
review and acceptance authority.

## Reviewer Guidance

Check that the PR base is the commit passed to `--base`, that the port cannot
fall over to a running server, and that a scope or rendering failure cannot
return success. Examine added and removed capture handling as well as pixel
mismatches. This is a local check, not an addon `test-run` replacement.
