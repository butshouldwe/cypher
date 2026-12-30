---
slice: time-series-chart
branch: feat/time-series-chart
pr: 0
repository: butshouldwe/cypher
created: '2026-12-30'
kind: feature
files:
  - .changeset/time-series-chart.md
  - apps/docs/src/component-docs.test.mjs
  - packages/cypher/package.json
  - packages/cypher/src/components/charts/chart-frame.tsx
  - packages/cypher/src/components/charts/chart-reader.tsx
  - packages/cypher/src/components/charts/cypher-area-chart.tsx
  - packages/cypher/src/components/charts/cypher-bar-chart.tsx
  - packages/cypher/src/components/charts/cypher-heatmap.tsx
  - packages/cypher/src/components/charts/cypher-line-chart.tsx
  - packages/cypher/src/components/charts/cypher-scatter-chart.tsx
  - packages/cypher/src/components/charts/cypher-time-series-chart.stories.tsx
  - packages/cypher/src/components/charts/cypher-time-series-chart.test.tsx
  - packages/cypher/src/components/charts/cypher-time-series-chart.tsx
  - packages/cypher/src/entries/charts.ts
  - packages/cypher/src/index.ts
  - packages/cypher/surface-facts.json
  - pnpm-lock.yaml
  - receipts/2026-12-30--time-series-chart.md
  - receipts/evidence/time-series-chart/development.txt
  - receipts/evidence/time-series-chart/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: time-series-chart
    run: "set -o pipefail; pnpm -C packages/cypher test time-series 2>&1 | awk '/Tests  /'"
    transcript: receipts/evidence/time-series-chart/head.txt
---

## Interpretation

In butshouldwe/cypher, a line chart spaces categories evenly. A ten-minute interval
should look ten times as wide as a one-minute interval when comparing readings.
The time series chart adds that option without changing categorical charts.

## Decision

Use one numeric window for every series. The reader selects a timestamp from the
union of sample times, then looks up each value at that exact time. It does not
borrow a nearby value. An isolated reading gets a dot. The same gaps break the
range band. Markers, spans and limits have text outside the drawing.

Reuse the frame, reader and table. Import the underlying scale constructors from
the existing Visx vendor package to keep the charts entry below its size limit.
Callers assign palette slots, set both ends of a fixed range and can supply a
formatter for elapsed time. This is an additive patch for the 0.4 release line.

## Invariants

- A null breaks the path rather than drawing a zero. A second series uses its own
  times and keeps its color after filtering. A selected time that remains in the
  window keeps focus and updates the open reading.
  probe: `set -o pipefail; pnpm -C packages/cypher test time-series 2>&1 | awk '/Tests  /'`
  red: `pnpm -C packages/cypher test src/components/charts/cypher-time-series-chart.test.tsx`
  expect: "L105.6,200L176,100L211.2,200"

The red command refers to the intermediate implementation before the gap fix.
The base had no such component. The expected failure is in the first pair below.

## Verification

- `receipts/evidence/time-series-chart/development.txt` shows the original failing
  and passing Vitest excerpts for gaps, keyboard reading, steps and date labels.
- `receipts/evidence/time-series-chart/head.txt` records the repeat run of all four
  focused tests. The filter prints the test total and preserves the runner status.
- `pnpm -C packages/cypher size` measured 44.38 kB at the base and 45.76 kB with
  the chart, minified and Brotli compressed. The limit remains 46 kB.
- `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check`,
  `pnpm typecheck`, `pnpm test` and `pnpm publish:check` passed on the implementation.
  Lint reported 42 new warnings and no new errors. The four suites passed 4,379 tests.
- `pnpm visual:check --base 74e3d0c39ec3838636718cf11d7b4f387fde1253` compared
  61 stories in ten themes with zero changed pixels on the implementation. Separate
  Storybook checks passed for all nine new stories with no accessibility violations.

At 320 and 1280 pixels, the annotated and six-series examples had no overlapping
axis labels across 25 themes. The lowest measured contrast against the canvas was
3.58:1 for lines and 4.86:1 for axis text. Keyboard, tap, Escape and the table
were checked in Chromium and WebKit.

In headless Chromium at 1280 pixels, eight charts with six series of 1,440 points
rendered in 129.5 ms with production React. Updates five seconds apart took 51.8,
52.0 and 41.7 ms. Timing began after data generation and ended one frame after all
48 paths appeared or changed. Focus and the open reading survived each refresh.

## Accepted risks

Opening the table for a long window can create many rows. The timings used closed
tables. Callers supply unique, increasing times per series and a nonempty window.

## Confidence

The tests check the rendered paths and the reader, not just the scales. The timing
sample describes one browser and workload, not a performance guarantee.

## Reviewer Guidance

In Readings, move through the gap and compare the tooltip with the table. Check
that the dashed series follows its own timestamps. Compare the existing categorical
charts as well, since they share the frame and scale imports.
