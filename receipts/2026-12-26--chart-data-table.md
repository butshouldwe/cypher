---
slice: chart-data-table
branch: feat/chart-data-table
pr: 0
repository: butshouldwe/cypher
created: '2026-12-26'
kind: feature
files:
  - .changeset/chart-data-table.md
  - packages/cypher/README.md
  - packages/cypher/src/components/charts/chart-container.tsx
  - packages/cypher/src/components/charts/chart-frame.tsx
  - packages/cypher/src/components/charts/chart-svg.tsx
  - packages/cypher/src/components/charts/chart-table.test.tsx
  - packages/cypher/src/components/charts/cypher-area-chart.stories.tsx
  - packages/cypher/src/components/charts/cypher-area-chart.tsx
  - packages/cypher/src/components/charts/cypher-bar-chart.stories.tsx
  - packages/cypher/src/components/charts/cypher-bar-chart.tsx
  - packages/cypher/src/components/charts/cypher-donut-chart.stories.tsx
  - packages/cypher/src/components/charts/cypher-donut-chart.tsx
  - packages/cypher/src/components/charts/cypher-heatmap.stories.tsx
  - packages/cypher/src/components/charts/cypher-heatmap.tsx
  - packages/cypher/src/components/charts/cypher-line-chart.stories.tsx
  - packages/cypher/src/components/charts/cypher-line-chart.tsx
  - packages/cypher/src/components/charts/cypher-scatter-chart.stories.tsx
  - packages/cypher/src/components/charts/cypher-scatter-chart.tsx
  - receipts/2026-12-26--chart-data-table.md
  - receipts/evidence/chart-data-table/charts.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: charts
    run: 'cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/charts'
    transcript: receipts/evidence/chart-data-table/charts.txt
---

## Interpretation

In butshouldwe/cypher #48, the accessible image name and description tell a
reader what the chart means but not the individual values. The table also
supports the dashboard use case in #49. Existing callers need no migration.

## Decision

A native disclosure sits below the measured plot, outside the image and the
keyboard tooltip. Its state is local. The six charts supply functions that
read the original inputs, not the rendered marks. This keeps a zero distinct
from a gap, and a heatmap mean distinct from the cells it summarizes.
Each line point gets its own row so the first line cannot hide later points.

The table shares category and number formatting with the chart where those
props exist. A named region scrolls independently. The plot keeps its ref,
height and wrapper attributes; the opt-in panel needs extra vertical space.

## Invariants

- Opening a stack exposes each series, and opening a grouped heatmap exposes
  the original cells. Loading, empty and error states do not show stale rows.
  probe: `cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/charts`
- Keyboard users can move from the disclosure to the named scroll region.
  probe: `pnpm -C apps/docs test:stories charts/cypher-`

## Verification

- `packages/cypher/src/components/charts/chart-table.test.tsx`: first the bar
  and then the five other charts lacked View data. A short first bar row
  produced two headers instead of three before measuring the widest row.
  All eight table cases passed in the final focused run.
- `receipts/evidence/chart-data-table/charts.txt`: 48 chart tests passed.
- `pnpm -C apps/docs test:stories charts/cypher-`: 25 stories passed with no
  violations in 25 axe audits. Synthetic Enter did not toggle the native
  summary in two initial plays. The browser tests now use real Enter; the
  interactive preview uses a click. Both paths Tab into the region.
- `packages/cypher/src/components/charts/chart-container.tsx`: compared the
  rendered Storybook root HTML with aeeee3003821445eb48b7a7843061bf9c73b6786.
  All 39 existing chart examples and captures matched at 1280 px. A one-pixel
  shift of the first example bar in the browser failed that comparison.
- `packages/cypher/src/components/charts/cypher-heatmap.tsx`: Chromium opened
  the 64 by 64 example in 157 ms in one local Storybook run, from keydown to
  the frame after all 4,096 cells were present. This is not a performance bound.
  Checked internal overflow at 320 and 375 px and keyboard scrolling at 320
  and 1280 px. All six chart stories kept their SVG markup and dimensions.
- `packages/cypher/src/components/charts/cypher-bar-chart.stories.tsx`: checked
  the focus ring in ordinary and forced colors. Chromium reported no axe
  violations in 60 checks at 320 px: six charts closed and open plus the bar
  disclosure in both states across 24 themes. WebKit tapped all six at 375 px.
- `pnpm -C packages/cypher exec size-limit --json`: charts went from 45,099
  to 45,900 bytes against the unchanged 46,000-byte budget.

## Accepted risks

Opening a large matrix creates the complete table. Costs grow with the number
of rows and the widest row. A formatted number may round the original value.
The existing image names, descriptions and tooltip APIs are unchanged.

## Confidence

The checks cover DOM semantics, browser layout, keyboard and emulated touch.
They do not establish spoken output on a physical screen reader or phone.

## Reviewer Guidance

Compare a bar's tooltip with the two columns in Time by team. Check the
blank Tuesday cell against Wednesday's zero in Support requests. Tab into the
heatmap table on a narrow screen and scroll right without moving the plot.
