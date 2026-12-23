---
slice: area-chart-gaps
branch: fix/area-chart-gaps
pr: 0
repository: butshouldwe/cypher
created: '2026-12-23'
kind: fix
control:
  base: 13f9acf7d820ffe67cb9c82ad524909b0cecbbed
  head: 3cb4d9c4452cb870a265f03278629d9762203652
  run: 'set -o pipefail; export NO_COLOR=1 pnpm_config_package_import_method=copy; git checkout -q 3cb4d9c4452c -- packages/cypher/src/components/charts/cypher-area-chart.test.tsx && pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 && pnpm --filter ''@butshouldwe/cypher...'' build >/dev/null 2>&1 && cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/charts/cypher-area-chart.test.tsx 2>&1 | awk ''/^(not ok|ok |1\.\.|# (tests|pass|fail))|^ *message:/{print}'''
  base_transcript: receipts/evidence/area-chart-gaps/base.txt
  head_transcript: receipts/evidence/area-chart-gaps/head.txt
files:
  - .changeset/area-chart-gaps.md
  - packages/cypher/README.md
  - packages/cypher/src/components/charts/cypher-area-chart.stories.tsx
  - packages/cypher/src/components/charts/cypher-area-chart.test.tsx
  - packages/cypher/src/components/charts/cypher-area-chart.tsx
  - receipts/2026-12-23--area-chart-gaps.md
  - receipts/evidence/area-chart-gaps/base.txt
  - receipts/evidence/area-chart-gaps/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: area-chart-gaps
    run: 'set -o pipefail; export NO_COLOR=1 pnpm_config_package_import_method=copy; git checkout -q 3cb4d9c4452c -- packages/cypher/src/components/charts/cypher-area-chart.test.tsx && pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 && pnpm --filter ''@butshouldwe/cypher...'' build >/dev/null 2>&1 && cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/charts/cypher-area-chart.test.tsx 2>&1 | awk ''/^(not ok|ok |1\.\.|# (tests|pass|fail))|^ *message:/{print}'''
    transcript: receipts/evidence/area-chart-gaps/head.txt
---

## Interpretation

In `butshouldwe/cypher`, a missing observation should interrupt only the series
it belongs to. That series contributes no height at the missing category. Its
other values, including zero, still belong in the plot and the tooltip.

## Decision

One accessor distinguishes an absent or undefined own value from a number.
The scale and stack count no height for a gap. Each series path skips that
point instead of drawing a line to zero. A path without any values stays
empty, preserving the original palette order. An isolated positive sample
uses the existing 1px stroke from its baseline to its top.

Skipping a point alone left a wedge: the lower curve stopped at a peak but
the upper curve continued through it with a different slope. Whenever a series
starts or stops, restart monotone interpolation for every edge at both ends of
that interval. A restart continues the same outline without a vertical stroke.
Only a real gap splits the outline. With no transitions the original curve
runs unchanged, including for a single datum.

## Invariants

- An absent, undefined or inherited value cannot poison a path or increase
  the maximum. Zero is present. Shared cubic edges match in opposite directions.
  probe: `cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/charts/cypher-area-chart.test.tsx`

## Verification

- `receipts/evidence/area-chart-gaps/base.txt` records two failing assertions.
  The control command puts the new test file on a clean copy of the pinned
  base, installs frozen dependencies, builds Cypher and runs the file.
  The TAP filter keeps the test names and assertion messages; pipefail retains
  the runner status. `control.head` is the commit with the code change. The
  only later commit adds this receipt and its evidence. The tested component's
  Git blob is `6a7f2878e39a2e0dd81c599542aa9f46c6c55d08`.
- `receipts/evidence/area-chart-gaps/head.txt` records both tests passing.
  `pnpm -C packages/cypher exec vitest run src/components/charts` passed 38 tests.
- `packages/cypher/src/components/charts/cypher-area-chart.stories.tsx`:
  `pnpm -C apps/docs test:stories cypher-area-chart.stories.tsx` passed all four
  stories. The axe addon reported zero violations in four audits. Missing Values
  inherits the individual examples' snapshot opt-out. Its keyboard play checks
  both the missing category and the isolated count.
- `packages/cypher/src/components/charts/cypher-area-chart.tsx`: in Chromium and
  WebKit at 375px and 1440px, the lower series `[5, 10, 90, gap, 90, 10, 5]`
  with 10 above it produced an invalid path on the base. A defined predicate
  alone separated the two fills by up to 41 CSS pixels. On the candidate the
  absolute difference was at most 0.25px, sampling 99 positions on each
  neighbouring interval at 0.25px vertical resolution, excluding strokes.
  The unit test checks the cubic controls rather than relying on pixel rounding.
  A separate local browser probe (seed 83927) checked 500 three-series stacks
  with neighbouring gaps in different series. All 1,844 shared segments per
  browser and width matched in reverse, compared with 464 failing stacks
  when only the predicate was applied.
- `packages/cypher/src/components/charts/cypher-area-chart.stories.tsx`: the
  rendered Storybook root HTML at 1440px matched byte for byte across all 35
  pre-existing chart stories. No existing chart test changed.
- `packages/cypher/package.json`: `pnpm -C packages/cypher size` reported
  44.55 kB before and 44.80 kB after for the minified, Brotli-compressed
  charts entry. The 46 kB limit is unchanged.

## Accepted risks

- Shared restarts may leave a corner in a continuing band. Two samples
  between restarts give a straight segment. A lone stroke can be faint.
- The original monotone interpolation can invert a thin band between samples.
  This is separate from a mismatch between two series at a shared boundary.
  This change does not repair non-numeric inputs or change `AreaDatum`.

## Confidence

The controls distinguish losing a run from separating two curves. The browser
checks cover both pointer and keyboard readings, not screen reader audio.

## Reviewer Guidance

Check the edges either side of a missing category and the isolated value at
13:00 in Missing Values. The curve adapter relies on the monotone generator
continuing from the end of its first edge without closing the area there.
