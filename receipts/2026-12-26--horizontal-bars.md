---
slice: horizontal-bars
branch: feat/horizontal-bars
pr: 0
repository: butshouldwe/cypher
created: '2026-12-26'
kind: feature
files:
  - .changeset/horizontal-bars.md
  - packages/cypher/README.md
  - packages/cypher/src/components/charts/chart-axis.tsx
  - packages/cypher/src/components/charts/chart-format.test.tsx
  - packages/cypher/src/components/charts/chart-frame.tsx
  - packages/cypher/src/components/charts/chart-reader.tsx
  - packages/cypher/src/components/charts/cypher-bar-chart.stories.tsx
  - packages/cypher/src/components/charts/cypher-bar-chart.tsx
  - packages/cypher/src/components/charts/cypher-heatmap.tsx
  - packages/cypher/src/components/charts/fit-row-labels.ts
  - packages/cypher/src/index.test.ts
  - receipts/2026-12-26--horizontal-bars.md
  - receipts/evidence/horizontal-bars/charts.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: charts
    run: 'cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/charts'
    transcript: receipts/evidence/horizontal-bars/charts.txt
---

## Interpretation

Part of #49 in butshouldwe/cypher. A ranked list needs room for category names
on the left. Horizontal bars are opt-in; existing charts need no migration.
The caller supplies the order. This change does not sort or aggregate data.

## Decision

The band scale runs down the plot for horizontal bars. One rectangle calculation
serves both orientations: a grouped series advances across the band and a stack
advances along the value axis. The reader uses the same band centers. Moving
the guide never replaces the SVG or creates a second live region.

The heatmap and bar chart share the font measurement and grapheme truncation
code. The left axis needs extra clearance for its ticks. Measuring every candidate
value label before thinning the bottom axis keeps a skipped tick from changing
the next measurement. Formatting never changes the category keys or scale.

## Invariants

- The first group is at the top. A stack starts at zero and the series touch.
  Formatters follow their data rather than the physical axis.
  probe: `cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/charts`
- Down and Up read the next and previous teams, Home and End select the ends,
  and Escape clears the visible status.
  probe: `pnpm -C apps/docs test:stories charts/cypher-bar-chart.stories`

## Verification

- `packages/cypher/src/components/charts/chart-format.test.tsx`: both new tests
  first saw minute ticks instead of Team Zulu and Team Alpha on the left.
  All 40 chart tests passed in `receipts/evidence/horizontal-bars/charts.txt`.
- `packages/cypher/src/components/charts/cypher-bar-chart.stories.tsx`: Down first
  left the reading at Customer support. All five stories then passed in Chromium
  with no axe violations in five audits. The first full test run exposed four
  failures in the separate portable render and axe suites: both new stories
  needed an explicit render function there. With those functions, the focused
  portable tests and all five browser stories passed.
- `packages/cypher/src/index.test.ts`: the root and family inventories both
  caught the new private label helper. Declaring that one internal path kept
  the exact checks and all 50 tests passed. No new entry point is exported.
- `packages/cypher/src/components/charts/chart-frame.tsx`: compared rendered
  Storybook root HTML and SVG strings with 245c4b0966f46ec870a622cfd6d496955529ad8b.
  All 37 existing chart stories matched. Moving the first example bar one pixel
  in a disposable browser page failed the same comparison.
- `packages/cypher/src/components/charts/chart-reader.tsx`: Chromium and WebKit
  exercised 8, 30 and 80 character names at 320, 375 and 1280 CSS pixels, in both
  modes with compact numbers and formatted durations. The themes share a font,
  so the test used the default Red Hat Mono in cypher and overrode the mono token
  in bubblegum (Liberation Mono) and architect (DejaVu Sans Mono). At 320 pixels
  the checks included pointer, tap, keyboard, one atomic status update per key
  move, and axe with the tooltip closed and open. No violations were reported.
- `packages/cypher/package.json`: `pnpm -C packages/cypher size` measured the
  charts entry at 44.8 kB before and 45.1 kB after, under the same 46 kB limit.

## Accepted risks

- Consumers still choose enough height for the number of categories. Ellipses
  save horizontal space, not vertical space. Enable the tooltip to recover a
  shortened name. The existing nonnegative scale and unique labels still apply.

## Confidence

The browser checks measure real tick bounds, not string length. They establish
live-region updates, not what every combination of screen reader and browser
will speak. The comparison covers chart stories, not every possible dataset.

## Reviewer Guidance

Open Horizontal Grouped at phone width. Tab in, move down to the shortened
team name and compare its full reading with the guide. In Horizontal Stacked,
check that the first series starts at the left and the reading lists both values.
