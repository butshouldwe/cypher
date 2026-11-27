---
slice: perf-counts-budgets
pr: 0
repository: butshouldwe/cypher
created: 2026-11-27
files:
  - packages/cypher/.size-limit.cjs
  - packages/cypher/package.json
  - packages/cypher/src/perf/hot-components.test.tsx
  - packages/cypher/test/perf/README.md
  - packages/cypher/test/perf/manifest.json
  - receipts/2026-11-27--perf-counts-budgets.md
  - receipts/evidence/perf-counts-budgets/full-tests.txt
  - receipts/evidence/perf-counts-budgets/preview-parity.txt
  - receipts/evidence/perf-counts-budgets/quality.txt
  - receipts/evidence/perf-counts-budgets/render-red.txt
  - receipts/evidence/perf-counts-budgets/render-repeat.txt
  - receipts/evidence/perf-counts-budgets/size-green.txt
  - receipts/evidence/perf-counts-budgets/size-red.txt
  - receipts/evidence/perf-counts-budgets/visual-base-control.txt
  - receipts/evidence/perf-counts-budgets/visual.txt
supersedes: []
depends_on: []
gate_config: []
probes:
  - name: size-green
    run: 'set -e; pnpm -C packages/cypher size --json'
    transcript: receipts/evidence/perf-counts-budgets/size-green.txt
---

## Interpretation

D15 calls for render-count and bundle-size regressions to fail the Cypher PR
quality job. This slice adds those two checks only. Timing, CodSpeed, fallow,
and React Compiler rules are outside the slice. GitHub `main` at start:
`c1f1a8613a0a0af7188a8726ed905b9ccdcd9cc1`.

## Decision

Keep one manifest at `packages/cypher/test/perf/manifest.json`. The test input
path makes changes to ceilings invalidate Turbo's test cache; the inventory
is not part of the published package. Include interactive controls, feedback
states and agent surfaces with at least seven static package call sites, plus
site-wide command and article-wide reading controls. The 11 selected entries
record 103 call sites across 72 component/file pairs. The adjacent README
records the source-search recipe and exclusions. Consumer provenance is published only in aggregate.

Use React Profiler commit counts (mount included) with no headroom and
minified Brotli JavaScript bytes with 3% headroom rounded up to a whole byte.
Keep all 20 existing barrel and whole-family budgets unchanged. The existing
GitHub Quality job already runs `pnpm test` and `pnpm -C packages/cypher size`
on pull requests, so no workflow or package dependency changes are necessary.

## Invariants

- Every manifest row runs a named jsdom interaction test and fails if its
  profiled subtree commits more than the measured baseline. A zero-commit
  measurement also fails.
  probe: `pnpm test --filter @butshouldwe/cypher -- src/perf/hot-components.test.tsx`
- Every manifest row has a named-import limit from its built family entry.
  The size probe expects a built workspace.
  probe: `pnpm -C packages/cypher size`

## Verification

Evidence: `receipts/evidence/perf-counts-budgets/`.

- At base, `pnpm test --force --concurrency=1` passed 2,397 Cypher tests and
  `pnpm -C packages/cypher size` passed. At implementation revision
  `f0d3c5d4eee98ac9b04d372edb7159e8ca905c67`, the same suite passed 2,408 Cypher
  tests (+11), 2,825 workspace tests total. `full-tests.txt` records the run.
- `render-repeat.txt` records 10 independent jsdom runs with identical
  counts. CommandPalette commits 9 times, ScrollProgress 1, and the other
  nine components 2 each. No test moved to browser mode.
- In a disposable copy, add a mount effect in Badge that sets local state
  from false to true. The full `pnpm test` run in `render-red.txt` reports
  `Badge committed 3 times (ceiling: 2)`; the other 2,407 Cypher tests pass. The unchanged source passes in `full-tests.txt` and
  `render-repeat.txt`.
- In a separate disposable copy, import `Flowchart` into `ScrollProgress`
  and render it with `mermaid="flowchart TD; A-->B"`. `size-red.txt` reports
  `ScrollProgress via /reading` at 38,733 bytes against 8,828 and exits 1.
  On unchanged source, `size-green.txt` records 8,570 bytes for that import
  and passes all 31 size checks.
- Lint, format check, typecheck, publish check and `pnpm -C apps/docs build`
  pass (`quality.txt`).
- `pnpm run visual:check --base c1f1a8613a0a0af7188a8726ed905b9ccdcd9cc1`
  exited 1 before diffing pixels: the teaching theme of
  `experimental-relax-booking--snapshot-stay-card` reported a render error.
  `visual-base-control.txt` reproduces the same error on the base plus a
  single inert JSON file to select all captures, with no performance-gate
  changes. Two earlier attempts were stopped by an occupied port 6106.
- `preview-parity.txt` compares the emitted preview HTML and assets from
  both Storybook builds (351 identical files), plus all 64 corresponding
  Chromium captures produced before the render error (64 byte-identical
  PNGs). The app-shell Core capture was also inspected. These are not a
  completed full-inventory visual run.

## Accepted risks

- Maintainer: Profiler counts committed work in each scenario's subtree, not
  aborted render attempts or a count of component-function invocations.
  Scenario counts do not measure all consuming applications' runtime paths.
- Maintainer: The local visual harness hits an inherited render error before
  the full inventory can be compared; the preview asset and partial PNG
  comparisons do not claim a green run of that harness.
- Maintainer: Static JSX counts measure source frequency, not production
  traffic. Repeat the documented search before revising the cut rule.

## Confidence

High in the local gates: the two disposable regressions fail at their named
checks and the untouched implementation passes. The built preview assets and rendered samples match; the full
local visual comparison remains unverified. No remote CI run was triggered.

## Reviewer Guidance

Check the source cut, especially layout-level components and local re-exports,
then check that the manifest remains in Turbo's test inputs and the package's
existing family and barrel limits are unchanged.
