---
slice: time-series-ticks
branch: fix/time-series-ticks
pr: 0
repository: butshouldwe/cypher
created: '2026-12-30'
kind: fix
control:
  base: 1b688df31229126c65d50192925c6118d0bec670
  head: f0ea238aa6b343081b0bd6b428c3280dfd4ad8f2
  run: "set -o pipefail; VITEST_STORYBOOK=true pnpm -C apps/docs exec vitest run --maxWorkers=1 cypher-time-series-chart.stories.tsx -t 'Fractional Hours' 2>&1 | awk '/^Error: Maximum update depth|^ +Tests  |^ +Test Files |^ +Errors  /'"
  base_transcript: receipts/evidence/time-series-ticks/base.txt
  head_transcript: receipts/evidence/time-series-ticks/head.txt
files:
  - packages/cypher/src/components/charts/chart-frame.tsx
  - packages/cypher/src/components/charts/cypher-time-series-chart.stories.tsx
  - packages/cypher/src/components/charts/fit-row-labels.ts
  - receipts/2026-12-30--time-series-ticks.md
  - receipts/evidence/time-series-ticks/base.txt
  - receipts/evidence/time-series-ticks/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: fractional-hours
    run: "set -o pipefail; VITEST_STORYBOOK=true pnpm -C apps/docs exec vitest run --maxWorkers=1 cypher-time-series-chart.stories.tsx -t 'Fractional Hours' 2>&1 | awk '/^Error: Maximum update depth|^ +Tests  |^ +Test Files |^ +Errors  /'"
    transcript: receipts/evidence/time-series-ticks/head.txt
---

## Interpretation

In butshouldwe/cypher, a 0 to 10 hour axis could alternate between long decimal
labels and short labels until React removed the chart. Keep both ends of the
window and as many evenly spaced ticks as fit. The chart has not shipped yet;
`.changeset/time-series-chart.md` already covers it.

## Decision

Reserve the edges for the two endpoint strings and the left value axis. Use the
horizontal bar chart's canvas measurement with the SVG tick font and tracking.
Start at the window's interval limit and try successively smaller counts. Reject
a grid if its spacing is below 88 pixels or any candidate needs more than the
spacing including 12 pixels of clearance. Fall back to just the two endpoints.
Use the exact upper bound rather than recovering it by floating point arithmetic.

For fixed dimensions, data, typography and deterministic formatters, neither the
margins nor the candidate widths depend on the previously displayed grid. The
finite search therefore returns the same count and insets on the next measurement,
which schedules no update. A resize or font change starts a fresh search. On a
sudden shrink, the old margins cannot give the nested SVG a negative width.

Line, area and vertical bar charts take category ticks from the domain. Scatter
requests five horizontal ticks from a numeric domain. None selects a new tick set
from measured margins. Horizontal bars thin ticks, but measure the full candidate
set before deciding the stride. They do not have this feedback loop.

## Invariants

- Fractional Hours renders measurable, separated time labels inside the chart
  with 0h and 10h at the ends. The Chromium job in `.github/workflows/quality.yml`
  runs the story through `pnpm -C apps/docs test:stories`.
  probe: `set -o pipefail; VITEST_STORYBOOK=true pnpm -C apps/docs exec vitest run --maxWorkers=1 cypher-time-series-chart.stories.tsx -t 'Fractional Hours' 2>&1 | awk '/^Error: Maximum update depth|^ +Tests  |^ +Test Files |^ +Errors  /'`

## Verification

- `receipts/evidence/time-series-ticks/base.txt` records Maximum update depth exceeded with just the new story overlaid on the base.
- `receipts/evidence/time-series-ticks/head.txt` records the same test passing. The focused run selects one story, not the full CI suite.
- `VITEST_STORYBOOK=true pnpm -C apps/docs exec vitest run --maxWorkers=1 cypher-time-series-chart.stories.tsx` passed all ten stories.
- `pnpm build` and `pnpm -C packages/cypher size` passed. The charts entry went from 45.76 to 45.88 kB against 46 kB.

Local packed npm and pnpm consumers in Chromium 153 raised React error 185 at
375 and 1280 pixels before the fix. Both now draw two segments and report the
missing 4h reading by keyboard. The 375 pixel view shows 0h, 5h and 10h. The
1280 pixel view with a 760 pixel wrapper shows two-hour steps. WebKit agreed on
the npm chart. The narrow story kept its labels inside the SVG across all 25
themes at both viewport sizes. Screenshots and browser logs accompany the review,
not the package.

The packed Chromium resize check sampled 320 to 1280 pixels and back, plus
375, 768 and 1280 pixel views. It compared successive SVG label boxes, positions
and strings, including windows ending at 1, 7, 10 and 12, UTC hour, midnight and
30-day windows, widening and narrowing formatters, empty and oversized strings,
changes to each bound and formatter, and post-mount font and tracking changes.
No console or page errors remained. Only deliberately oversized endpoint labels
crossed the bounds. The review summary records final repository gates separately.

## Accepted risks

A label wider than the chart keeps its tick and full string. Its margin is limited
to a quarter of the width, leaving the trace visible. The SVG clips the excess and
the label can overlap its neighbor. Two endpoint strings that cannot fit together
are not shortened. Callers should use shorter labels in that case.

## Confidence

The browser regression covers actual SVG geometry, not simulated text widths.
The resize samples exercise remeasurement, not every possible font or custom CSS.

## Reviewer Guidance

Compare the gap and keyboard reading in Fractional Hours with the data table.
Resize through the point where thirds stop fitting and try a formatter that makes
halves longer instead. Check the shared categorical charts for visual drift.
