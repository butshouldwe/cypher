---
slice: data-table-view
branch: feat/data-table-initial-state
pr: 0
repository: butshouldwe/cypher
created: '2026-12-23'
kind: feature
files:
  - .changeset/data-table-view.md
  - apps/docs/src/component-docs.test.mjs
  - packages/cypher/README.md
  - packages/cypher/src/components/ui/data-table-view.stories.tsx
  - packages/cypher/src/components/ui/data-table.stories.tsx
  - packages/cypher/src/components/ui/data-table.test.tsx
  - packages/cypher/src/components/ui/data-table.tsx
  - packages/cypher/src/components/ui/table.test.tsx
  - packages/cypher/src/components/ui/table.variants.ts
  - packages/cypher/src/entries/ui.ts
  - packages/cypher/src/index.ts
  - packages/cypher/surface-facts.json
  - receipts/2026-12-23--data-table-view.md
  - receipts/evidence/data-table-view/tables.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: tables
    run: 'cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/ui/data-table.test.tsx src/components/ui/table.test.tsx'
    transcript: receipts/evidence/data-table-view/tables.txt
---

## Interpretation

The plan in butshouldwe/cypher #50 gives apps two ways to use the same table.
A first sort belongs in the first HTML response. State that must stay in sync
with a URL belongs to the app. Only the two table headers in #89 are in scope.

## Decision

DataTable builds the instance and passes it to DataTableView. The wrapper seeds
pagination once, with the explicit page size, the initial size or 10, in that
order. TanStack initializes the other state, including the filter. Its queued
page reset uses its initial page index, so DataTable keeps that target at zero
and supplies the opening page as controlled pagination instead. The view reads
the mutable instance on every render. A row model or manual mode enables each set of controls.
Header spans come from the instance, not the number of top-level definitions.

A height limit on the outer flex column lets the scroll box shrink without
moving the pager into it. The shared sticky variant isolates that box so the
header stays above the rows but cannot paint over a later dialog.

## Invariants

- The first page and sort direction agree on the server. Controlled actions
  reach the caller. Sorting, filtering and data changes reset DataTable to page one.
  A core-only instance has no sorting, filter or page controls.
  Sticky table headers stay in their own stacking context.
  probe: `cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/ui/data-table.test.tsx src/components/ui/table.test.tsx`

## Verification

- `packages/cypher/src/components/ui/data-table.test.tsx`: on e02af87847b7057abc50bbdbf5edfdccefb8156b,
  the first cell was row-1 instead of row-15. The filter, initial page,
  name and grouped header checks also failed. The view did not exist. With
  the renderer extracted but no model checks, core-only tables showed buttons.
  The original three tests passed unchanged.
- `packages/cypher/src/components/ui/data-table.test.tsx`: four checks failed
  on a first draft of this change after flushing queued resets. A single match
  and a data shrink both showed “No records match.” Clearing the initial filter
  showed row-6, not row-1. Descending sort showed row-10, not row-15. Page two
  in server HTML correctly started with row-6 throughout. All 29 table tests
  now pass. See `receipts/evidence/data-table-view/tables.txt`.
- `packages/cypher/src/components/ui/data-table.tsx`: in Chromium with 24 rows
  and five per page, the opening row remained row-6. Filtering showed row-3,
  clearing showed row-1, descending sort showed row-24 and shrinking to two
  rows showed row-1. The sorted server HTML returned 4 then 2 on page two of
  the four-number fixture before any client script ran.
- `packages/cypher/src/components/ui/data-table.stories.tsx`: in Chromium at
  375 and 1440 pixels, Tab focused the scroll box and Page Down moved the rows.
  With max-h-80 the header stayed at y=17 and the pager at y=280. Both tables
  had 6px compact cell padding. At the overlap with the dialog title, hit
  testing changed from the sticky Table header to the title. The new sticky
  DataTable also returned the title.
- `packages/cypher/src/components/ui/data-table.tsx`: Chromium reported Named
  for aria-label alone, CAPTION for a caption alone (styled uppercase) and
  Named for both. The visible caption remained. No caption appeared with only
  a label. The packed UI entry rendered 6 before 4 with descending aria-sort.
- `packages/cypher/src/components/ui/data-table-view.stories.tsx`: the controlled
  example paged and sorted, matched the hidden category and sorted by keyboard.
  `pnpm -C apps/docs test:stories data-table` passed four stories with no axe
  violations. The two new stories also had no axe findings in Chromium across
  24 themes at both widths. Across 13 existing stories at both widths in Chromium
  and WebKit, all 52 resting PNGs matched the base on the completed comparison.
  One earlier WebKit phone capture of Table Themes differed transiently.
- `apps/docs/src/component-docs.test.mjs`: the exact type inventory rejected
  DataTableViewProps before the list was updated. All six docs tests passed
  with a dedicated view story. The public UI module count is unchanged.
- `packages/cypher/surface-facts.json`: the first full test run failed all
  three surface-facts comparisons on that draft. Regenerating with
  `pnpm -C packages/cypher generate:surface-facts` changed only the Storybook
  title count from 168 to 169. The surface and README checks then passed
  all seven cases. No change to AGENTS.md was required.
- `packages/cypher/src/entries/ui.ts`: a separate strict TypeScript app installed
  the local tarball. Both entry points accepted the inferred row type without a
  cast and rejected an unknown field. `pnpm -C packages/cypher size` reported
  183.09 to 183.32 kB for the UI entry, below the unchanged 216 kB budget.

## Accepted risks

- A manual instance must provide its own data updates. Numbered pagination
  requires a known page count. Consumers should not memoize by table identity.
  DataTableView leaves the caller’s reset policy intact. As documented in
  `packages/cypher/README.md`, a nonzero initial page on that instance can
  become invalid after filtering; the caller must manage those resets.
- Sticky first columns and expandable rows remain outside this API. Other
  overlays in #89 need independent checks. No existing assertion was removed.

## Confidence

The tests exercise the public components and real TanStack models. The local
browser replay reproduced the queued reset failure and the corrected rows.
The evidence covers desktop engines, not a physical phone or hosted snapshots.

## Reviewer Guidance

Open page two, filter to one match and clear the field. Check after the queued
update, not just in the input handler. Repeat for sorting and replacing data.
Check initial sorting before hydration and filter a hidden column after paging.
Scroll the compact story and open a dialog whose title intersects the header.
