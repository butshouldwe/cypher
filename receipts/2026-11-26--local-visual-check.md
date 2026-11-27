---
slice: local-visual-check
pr: 0
repository: butshouldwe/cypher
created: 2026-11-26
files:
  - AGENTS.md
  - apps/docs/visual/cli.mjs
  - apps/docs/visual/compare.browser.mjs
  - apps/docs/visual/core.check.mjs
  - apps/docs/visual/core.mjs
  - apps/docs/visual/package.json
  - apps/docs/visual/pnpm-lock.yaml
  - apps/docs/visual/run.mjs
  - apps/docs/visual/vitest.config.mjs
  - docs/VISUAL-CHECK.md
  - package.json
  - receipts/2026-11-26--local-visual-check.md
  - receipts/evidence/local-visual-check/busy-fixed.txt
  - receipts/evidence/local-visual-check/cold.txt
  - receipts/evidence/local-visual-check/control-red.txt
  - receipts/evidence/local-visual-check/harness-only-fixed.txt
  - receipts/evidence/local-visual-check/logic-fixed.txt
  - receipts/evidence/local-visual-check/logic.txt
  - receipts/evidence/local-visual-check/no-op-fixed.txt
  - receipts/evidence/local-visual-check/no-op.txt
  - receipts/evidence/local-visual-check/reverted-fixed.txt
  - receipts/evidence/local-visual-check/reverted.txt
  - receipts/evidence/local-visual-check/timeout-fixed.txt
  - receipts/evidence/local-visual-check/verified-cold.txt
  - receipts/evidence/local-visual-check/verified-warm.txt
  - receipts/evidence/local-visual-check/warm.txt
gate_config: []
depends_on: []
supersedes: []
probes:
  - name: logic
    run: node --test apps/docs/visual/core.check.mjs
    transcript: receipts/evidence/local-visual-check/logic-fixed.txt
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
The local harness has its own package and lockfile. Adding or changing it
does not perturb Storybook’s workspace dependencies or open a preview. Only
the `visual:check` script is ignored in the root manifest; other manifest
and workspace lockfile changes still count.

Cache and report files live outside the checkout. Any changed RGBA pixel, image
size change, or added/removed capture blocks the command.

## Invariants

- Prose, declaration, test and harness-only changes do not start a browser.
  Preview dependencies can. Capture selection includes eligible stories from
  both revisions. The base cache key changes with the base, browser or fonts.
  Completion is latched; a timeout records the story, revision side, theme
  and capture stage rather than being counted as a pixel mismatch.
  Install the isolated tooling as documented in `docs/VISUAL-CHECK.md` first.
  probe: `node --test apps/docs/visual/core.check.mjs`

## Verification

- `harness-only-fixed.txt`: the exact `pnpm run visual:check --base` invocation
  against GitHub base `f397a5555e25bb42f1cbd82d9099cd644eba05f5`
  exited 0 in under a second (0 captures). The earlier run fell back to all
  eligible stories because the harness changed the workspace dependency graph
  and root manifest. Both workspace dependency files now match the base.
- Storybook's `completing` phase can pass between Playwright polling ticks.
  The check now records `storyFinished` before navigation can miss it and
  keeps the 25-second Playwright wait. `timeout-fixed.txt` drops the success
  event in a disposable canary and measures a real timeout for
  `foundations-theme-frontier-hexreign-blood-cathedral--snapshot` / Core.
  The JSON retained scope and returned `status: "error"`, not `"diff"`;
  the command exited 1.
- `verified-cold.txt` and `verified-warm.txt`: the one-CSS-pixel Badge control
  compared 100 captures (10 affected stories × 10 themes of 57 eligible stories)
  at 1200 px. Both exit 1 with `status: "diff"` and name the Status Indicators
  family. Cold cache: 264 seconds and 100 base renders. Warm cache:
  100 seconds and zero base renders, below the five-minute fallback.
  The Core family diff contains 35,289 changed pixels; the inspected difference
  is confined to the Badge specimens. PNGs stay in the local report. To replay,
  commit a Badge root style of `translate: '1px'` in a disposable branch and
  compare it to its immediate parent twice with an initially empty shared visual
  cache (`XDG_CACHE_HOME`; keep `PLAYWRIGHT_BROWSERS_PATH` fixed). Set `MODE=cold`
  or `MODE=warm` for the corresponding transcript command.
- `no-op-fixed.txt` and `reverted-fixed.txt`: a prose-only commit and the
  exact revert of the planted visual delta both pass with empty scope.
- `logic-fixed.txt`: six checks pass, including independent cache invalidation
  for each of the Chromium build and font hash. `control-red.txt` records the
  failures in a disposable copy when the new guards are disabled.
- `busy-fixed.txt`: an occupied port 6106 blocks the command without an HTTP
  request to the process occupying it.
- The earlier `cold.txt`, `warm.txt`, `no-op.txt`, `reverted.txt` and
  `logic.txt` are the pre-fix comparisons; the `*-fixed.txt` and `verified-*`
  transcripts are the repeat run. Transcripts are in
  `receipts/evidence/local-visual-check/`.

## Accepted risks

- Maintainer: the local dev render is not Chromatic. A story with a JS animation
  or a changing remote asset may produce a real pixel mismatch on unchanged
  source. Investigate rather than increasing the threshold. Timing was measured
  for the one-component canary, not the full inventory fallback.
- Maintainer: Storybook’s prepared-story store is version-sensitive. A missing
  store, missing completion event or malformed tool response fails the check.
  Confirm the 57-story inventory when upgrading Storybook. The browser still
  supplies the development value for bracket-form `NODE_ENV` reads that are
  not replaced by Vite dev.

## Confidence

The canary established discovery through a component’s family stories, one-pixel
sensitivity, and reuse of the base images. The exact harness diff, no-op and
revert established that an unchanged visual input tree does not consume
browser work. Chromatic retains review and acceptance authority.

## Reviewer Guidance

Check that the PR base is the commit passed to `--base`, that the port cannot
fall over to a running server, and that a scope or rendering failure cannot
return success. Examine added and removed capture handling as well as pixel
mismatches. This is a local check, not an addon `test-run` replacement.
