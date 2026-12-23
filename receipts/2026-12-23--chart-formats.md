---
slice: chart-formats
branch: feat/chart-tick-formats
pr: 0
repository: butshouldwe/cypher
created: '2026-12-23'
kind: feature
files:
  - .changeset/chart-formats.md
  - packages/cypher/README.md
  - packages/cypher/src/components/charts/chart-format.test.tsx
  - packages/cypher/src/components/charts/chart-frame.tsx
  - packages/cypher/src/components/charts/cypher-area-chart.stories.tsx
  - packages/cypher/src/components/charts/cypher-area-chart.tsx
  - packages/cypher/src/components/charts/cypher-bar-chart.stories.tsx
  - packages/cypher/src/components/charts/cypher-bar-chart.tsx
  - packages/cypher/src/components/charts/cypher-heatmap.stories.tsx
  - packages/cypher/src/components/charts/cypher-heatmap.tsx
  - packages/cypher/src/components/charts/cypher-line-chart.stories.tsx
  - packages/cypher/src/components/charts/cypher-line-chart.tsx
  - receipts/2026-12-23--chart-formats.md
  - receipts/evidence/chart-formats/charts.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: charts
    run: 'cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/charts'
    transcript: receipts/evidence/chart-formats/charts.txt
---

## Interpretation

Part of butshouldwe/cypher #49. A dashboard should be able to show percentages
and durations without converting its data to strings. Discrete observations
need a choice of line shape. Heatmap labels are display text, not identifiers.

## Decision

ChartFrame consumes the two formatters before forwarding container props. It
passes a single value to each callback and measures the SVG ticks only when
formatting is requested. Leaving tickFormat absent preserves compact numbers.
The line and fill share a curve, with steps changing halfway between points.

The heatmap measures the names selected for display, including bucket ranges,
using the rendered row font and a canvas. The existing text metrics hook waits
for fonts and reports line counts rather than single-line advance widths.
The ref measures before paint and observes text size changes. The gutter has a
56px floor and stops growing at half the chart width to preserve cell space.
Truncation respects grapheme boundaries and keeps the full name in SVG titles.
Row and column positions identify labels even when the same name occurs twice.

## Invariants

- Equal formatted categories retain separate positions. A line and its area
  use the same interpolation. Repeated heatmap labels render without key
  warnings, and a summary formats the mean and both extremes.
  probe: `cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/charts`

## Verification

- `receipts/evidence/chart-formats/charts.txt`: 30 chart tests passed, including
  the original 25 unchanged. On 763f60d5d3cd156c03425cc56d6856435fba828c the
  new cases reproduced raw ticks, cubic paths for both alternatives, duplicate
  keys and raw titles. The base Chromium run also reproduced the clipped names.
- `packages/cypher/src/components/charts/chart-frame.tsx`: in Chromium at 375
  and 1440px, percentages, durations, currency and formatted categories fit on
  bar, line and area charts. All six default fixture SVGs matched the base.
- `packages/cypher/src/components/charts/cypher-heatmap.tsx`: both 30-character
  names fit at desktop width. At 375px the wide name had an ellipsis and a
  full title. The stock themes share Red Hat Mono. The check also substituted
  DejaVu Sans Mono in architect and IPAGothic in daydream. The 128 by 128
  fixture retained repeated range names and formatted mean, min and max.
- `packages/cypher/src/components/charts/cypher-heatmap.stories.tsx`:
  `pnpm -C apps/docs test:stories cypher-bar-chart cypher-line-chart cypher-heatmap cypher-area-chart`
  passed ten stories with no axe violations. All 26 existing chart stories
  had identical rendered root HTML at 1200px. Six examples are new.
- `packages/cypher/src/components/stories.test.tsx`: the first `pnpm test`
  failed to compose six new stories for both rendering and axe. Supplying the
  same explicit render functions as the existing examples restored all 24
  chart checks selected by `pnpm -C packages/cypher test src/components/stories.test.tsx src/stories.a11y.test.tsx -t charts/cypher-`.
- `packages/cypher/package.json`: a strict TSX consumer of the packed charts
  entry compiled with all new props. The invalid curve spline gave TS2322.
  `pnpm -C packages/cypher size` measured 42.21 to 43.00 kB compressed for
  charts, below the unchanged 46 kB limit.

## Accepted risks

- Very dense categories can still overlap. Formatters do not thin ticks or
  change scales. The minimum upper bound of one still compresses small ratios.
- Margins grow only when a formatter is set. Without one, a long last category
  on a line or area chart is still cut off at the right edge, as it was before.
- The full shortened name is available in native SVG titles, not a new
  keyboard or touch tooltip. No data table or horizontal layout is included.

## Confidence

The tests cover the emitted paths and formatter contracts. Browser measurements
cover actual glyph widths, which a simulated DOM cannot establish. They do not
predict every combination of custom fonts and application styles.

## Reviewer Guidance

Compare the three line examples on the same data. Check the last category on a
phone and the first column in Long Rows. The chart family snapshot intentionally
keeps the old examples. No migration is required for existing charts.
