---
slice: chart-tooltips
branch: feat/chart-value-tooltips
pr: 0
repository: butshouldwe/cypher
created: '2026-12-23'
kind: feature
files:
  - .changeset/chart-tooltips.md
  - apps/docs/src/component-docs.test.mjs
  - packages/cypher/README.md
  - packages/cypher/src/components/charts/chart-frame.tsx
  - packages/cypher/src/components/charts/chart-reader.test.tsx
  - packages/cypher/src/components/charts/chart-reader.tsx
  - packages/cypher/src/components/charts/chart-tooltip.tsx
  - packages/cypher/src/components/charts/cypher-area-chart.stories.tsx
  - packages/cypher/src/components/charts/cypher-area-chart.tsx
  - packages/cypher/src/components/charts/cypher-bar-chart.stories.tsx
  - packages/cypher/src/components/charts/cypher-bar-chart.tsx
  - packages/cypher/src/components/charts/cypher-heatmap.stories.tsx
  - packages/cypher/src/components/charts/cypher-heatmap.tsx
  - packages/cypher/src/components/charts/cypher-line-chart.stories.tsx
  - packages/cypher/src/components/charts/cypher-line-chart.tsx
  - packages/cypher/src/entries/charts.ts
  - packages/cypher/src/index.test.ts
  - packages/cypher/src/index.ts
  - receipts/2026-12-23--chart-tooltips.md
  - receipts/evidence/chart-tooltips/charts.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: charts
    run: 'cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/charts'
    transcript: receipts/evidence/chart-tooltips/charts.txt
---

## Interpretation

Part of #49 in butshouldwe/cypher. Readers need the number behind a mark,
including each separate contribution to a stack. An app can opt in without
changing its data, axes or accessible summary. There is no migration for apps
that omit the option. Scatter and donut have no formatters and stay out.

## Decision

The plot and the reader share the same category scale. The reader uses the
first center and the scale step, or the heatmap cell dimensions, to select a
position. The measured SVG is a stable child. No cell owns a pointer handler.
Line series join by x, not by ordinal. Area readings omit absent keys but keep
zero and use the original key index for color. The heatmap uses the longest row when
interactive so later cells remain inside the plot even if the first row is short.

Each tab stop starts with the SVG name, followed by the arrow-key instruction.
The application role, unlike a group, asks assistive technology to pass those
keys through to the chart. The image keeps its original semantics.
The reading is the only atomic status region. For bars with no chart title,
a description preserves the series names that Chromium previously took from
the native title.

A touch release selects without canceling scrolling. Touch leave does not hide
the reading. Escape on the chart reaches the app's key handler before it can
dismiss a containing dialog. Hover without focus needs a document listener.
It checks both Dialog and AlertDialog so a press on a sibling dismisses only
the reading first. An isolated layer keeps the reading below a modal without
a global z-index.

## Invariants

- Stacks show contributions, lines and areas skip gaps without shifting colors,
  custom content gets raw data and empty matrix positions do not become zero.
  probe: `cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/charts`

## Verification

- `packages/cypher/src/components/charts/chart-reader.test.tsx`: the area test
  first read `Bsent0missing0read4`. It now reads `Bsent0read4` and the last
  swatch matches the third path. Both engines reproduced the original error.
- `packages/cypher/src/components/charts/chart-reader.tsx`: the first version
  closed an AlertDialog on the first Escape when Cancel had focus and the
  chart was hovered. Focus on the chart already worked. Both paths now take
  two presses in both engines. The 548 browser checks passed. Tabbing through
  two charts exposed distinct application names beginning with “Bar chart” and
  “Weekly hours”, not just the shared instruction. Chromium still exposed the
  image descriptions “Sent, Read” and “Time worked”.
- `packages/cypher/README.md`: the last byte was 84. Restoring the final newline
  brings it back to 10.
- `apps/docs/src/component-docs.test.mjs`: the first full `pnpm test` rejected
  the new export. The exact public type inventory now includes `ChartTooltipDatum`.
- `packages/cypher/src/index.test.ts`: the next build caught the missing private
  module entry in both export checks. The reader joins the frame and SVG in the
  exact internal list. Only the datum type joins the public exports.
- `receipts/evidence/chart-tooltips/charts.txt`: 36 tests passed. The first
  new test failed on the original bar chart because it had no keyboard target.
  The line and area cases also lacked that target before wiring. The heatmap
  cases still had native titles. The 30 existing tests were not changed.
- `packages/cypher/src/components/charts/chart-reader.tsx`: at 375px in Chromium
  and Playwright WebKit, mouse, keyboard and touch selected the expected
  categories and cells, including all four corners and the center of both
  matrices. The visible text updated once per sampled keyboard move. Axe
  reported no violations open or closed. The first Escape kept the dialog open
  on focus and hover; the second closed it. A touch drag scrolled Chromium.
  The first WebKit replay timed out setting page content. Both engines then
  passed the unchanged check. The base at
  `bdec77117fc9b39c981f403c21e9c3e14680e03b` lacked all six keyboard targets.
- `packages/cypher/src/components/charts/cypher-heatmap.tsx`: on a 64 by 64 matrix,
  getters on one value per row and a canvas measureText counter both recorded
  128 calls during setup. Neither counter increased across 16 mouse moves away
  from the sampled column in either browser. The reading changed without
  another matrix traversal or text measurement.
- `packages/cypher/src/components/charts/cypher-bar-chart.stories.tsx`:
  `pnpm -C apps/docs test:stories cypher-bar-chart.stories.tsx cypher-line-chart.stories.tsx cypher-area-chart.stories.tsx cypher-heatmap.stories.tsx`
  passed 14 stories, including four new keyboard plays. The browser addon
  reported zero violations. All 32 original chart stories had identical
  rendered root HTML against the base at 1200px, both unset and with false
  supplied at the component boundary. A transient network change interrupted
  the initial comparison; the complete rerun passed. The four new stories are
  interactive examples, not new visual baselines.
- `packages/cypher/src/entries/charts.ts`: a strict TypeScript consumer of the
  extracted package accepted boolean and function props on all four charts and
  the type from both public entries. A string prop failed with TS2322.
  `pnpm -C packages/cypher size` measured 43.00 kB before and 44.55 kB after against a 46 kB limit.

## Accepted risks

Duplicate bar labels already share a band. The first matching datum supplies
its reading. A large tooltip may extend below a short chart. The overflow
utility targets the measurement wrapper produced by the current visx ParentSize;
check that wrapper again on an upgrade. An outer clipping ancestor still clips.
Custom tooltip content must be readable and non-interactive.

On the base, a missing area key can put `NaN` in an SVG path and hide that
series even where it has values. The sparse example produced identical path
strings before and after in Chromium and WebKit. Only the reading changed.

## Confidence

The browser checks cover the built components, with real input events. They
check native Chromium names and descriptions, Playwright ARIA snapshots in
both engines and live-region updates, not speech output.
No physical phone, Safari app or screen reader was used.

## Reviewer Guidance

Compare the tooltip stories with their examples. Try an arrow key on a stack,
then a tap on a shortened heatmap name. Tab between two titled charts. In a
Dialog or AlertDialog, hover the plot with the button focused. Press Escape
twice: the first press should leave the dialog open and the second should close it.
