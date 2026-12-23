---
slice: chart-names
branch: fix/chart-names
pr: 0
repository: butshouldwe/cypher
created: '2026-12-23'
kind: fix
control:
  base: d970ec465b2411b8c2451e8f1e5eb3a647a15e6b
  head: a60238616b07f86c490e92175d39c41c9025b555
  run: 'set -o pipefail; export pnpm_config_package_import_method=copy; pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 && git restore --source=a60238616b07f86c490e92175d39c41c9025b555 -- packages/cypher/src/components/charts/charts.test.tsx && cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/charts/charts.test.tsx -t "chart accessibility" 2>/dev/null | awk "(/^(not )?ok / && !/SKIP/) || /message:/"'
  base_transcript: receipts/evidence/chart-names/base.txt
  head_transcript: receipts/evidence/chart-names/head.txt
files:
  - receipts/evidence/chart-names/base.txt
  - receipts/evidence/chart-names/head.txt
  - .changeset/chart-names.md
  - packages/cypher/README.md
  - packages/cypher/src/components/charts/chart-frame.tsx
  - packages/cypher/src/components/charts/chart-svg.tsx
  - packages/cypher/src/components/charts/charts.test.tsx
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
  - packages/cypher/src/index.test.ts
  - receipts/2026-12-23--chart-names.md
  - receipts/evidence/chart-names/charts.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: charts
    run: 'cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/charts'
    transcript: receipts/evidence/chart-names/charts.txt
---

## Interpretation

Part of #48 in butshouldwe/cypher. Two bar charts on a page need distinct
names, and each chart needs a way to summarize the data. This patch covers
the six complete charts exported by the charts entry. It keeps the image role
and leaves the data table for the second part of the issue.

## Decision

The proposed `title` already supplies the wrapper's native tooltip. Instead,
`chartTitle` overrides the SVG's `aria-label`. `description` points the image
to a nonvisual SVG `desc` using `aria-describedby` and React's `useId`.
No new SVG `title` is necessary. With a custom name but no description, a bar
chart with series points to an empty `desc` so Chromium does not substitute
the existing series tooltip. Summary heatmaps keep the caller's exact name
and explain the mean after any caller description.

## Invariants

- The SVG owns the name and summary. A wrapper tooltip and a series tooltip
  can coexist with them. Two measured charts keep distinct IDs on hydration.
  probe: `cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/charts`

## Verification

- `packages/cypher/src/index.ts`: Chromium defaults at the base and without
  either new prop at the implementation commit:

  | Export | Accessible name | Description |
  | --- | --- | --- |
  | CypherBarChart | Bar chart | None without series; comma-separated series otherwise |
  | CypherLineChart | Line chart | None |
  | CypherAreaChart | Area chart | None |
  | CypherScatterChart | Scatter plot | None |
  | CypherDonutChart | Donut chart | None |
  | CypherHeatmap | Heatmap | None |
  | CypherHeatmap above 4,096 values | Heatmap (mean-aggregated summary) | None |

  ChartContainer measures a region, not an image. Axes, legends, tooltips and
  color helpers are not charts. The separate stretch exports OrgChart and
  CypherMap use the container for sizing only, with their own SVG names
  (`Org chart rooted at <root label>` and `Map`). GanttChart names individual
  tasks by milestone or date range, not a single image. Flowchart labels a
  diagram application (`Flowchart` by default). None uses the chart frame or
  supplies a default image description through the charts entry.
- `packages/cypher/src/components/charts/charts.test.tsx`: carrying just this
  test file onto the base made all four new cases fail. All four passed on
  the implementation. See `receipts/evidence/chart-names/base.txt` and
  `receipts/evidence/chart-names/head.txt`. The full chart run passed 25 tests.
- `packages/cypher/src/components/charts/chart-svg.tsx`: inspected Chromium's
  accessibility tree after hydrating the built charts entry. Checked neither
  prop, both, name only and description only, including bars with and without
  series and both heatmap modes. Mismatches fell from 24 of 32 to zero.
  No duplicate IDs, console errors or hydration warnings on the new build.
  Responsive charts wait for measurement before drawing. The unit test also
  supplies a measured width on the server so IDs are present before hydration.
- `packages/cypher/src/components/charts/cypher-bar-chart.stories.tsx` and the
  other five Example stories: resting PNGs matched byte for byte at 375 and
  1440 pixels across 24 themes in Chromium and the Cypher theme in WebKit.
  The six Chromium story roots had no axe violations at phone width.

- `packages/cypher/src/index.test.ts`: the first `pnpm test` run failed the
  barrel and family inventory checks because the new private renderer was
  missing from the exact list. Recorded `chart-svg.tsx` beside `chart-frame.tsx`.
  No export or assertion changed. All 75 tests passed with
  `pnpm -C packages/cypher exec vitest run src/index.test.ts src/components/charts`.

## Accepted risks

- The accessible description is a summary, not access to each data point.
  The image role still hides chart internals from assistive technology.
- Browser accessibility trees do not verify every screen reader's speech.
  The series fallback was checked specifically in Chromium.

## Confidence

The new examples exercise each public prop, including separate series text.
The browser results cover local builds, not hosted Chromatic or a device lab.

## Reviewer Guidance

Compare the bar Example's name and description with its unchanged series title.
Check that a named summary heatmap still announces what each cell represents.
