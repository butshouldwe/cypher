---
slice: forced-colors-states
branch: fix/forced-colors-states
pr: 0
repository: butshouldwe/cypher
created: '2026-12-25'
kind: fix
control:
  base: cc93822bff9512bde0bb6ddc15cf1e74372caa6f
  head: 1d6215f5f1e5a80a166615f011cd98e58f7f65a6
  run: 'NO_COLOR=1 pnpm -C apps/docs test:stories choice-controls.stories ui/combobox.stories ui/autocomplete.stories ui/select.stories ui/dropdown-menu.stories ui/command-palette.stories'
  base_transcript: receipts/evidence/forced-colors-states/base.txt
  head_transcript: receipts/evidence/forced-colors-states/head.txt
files:
  - .changeset/forced-colors-states.md
  - apps/docs/state-marks.mjs
  - apps/docs/story-setup.mjs
  - apps/docs/vitest.config.ts
  - packages/cypher/src/components/stretch/rating.tsx
  - packages/cypher/src/components/ui/autocomplete.variants.ts
  - packages/cypher/src/components/ui/combobox.variants.ts
  - packages/cypher/src/components/ui/command-palette.variants.ts
  - packages/cypher/src/components/ui/menu-entries.tsx
  - packages/cypher/src/components/ui/menu.variants.ts
  - packages/cypher/src/components/ui/radio-group.variants.ts
  - packages/cypher/src/components/ui/select.variants.ts
  - packages/cypher/src/components/ui/switch.variants.ts
  - packages/cypher/src/components/ui/tabs.variants.ts
  - packages/cypher/src/stories/choice-controls.stories.tsx
  - receipts/2026-12-25--forced-colors-states.md
  - receipts/evidence/forced-colors-states/base.txt
  - receipts/evidence/forced-colors-states/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: state-marks
    run: 'NO_COLOR=1 pnpm -C apps/docs test:stories choice-controls.stories ui/combobox.stories ui/autocomplete.stories ui/select.stories ui/dropdown-menu.stories ui/command-palette.stories'
    transcript: receipts/evidence/forced-colors-states/head.txt
---

## Interpretation

In butshouldwe/cypher, choosing a value must leave a mark after focus moves
away. A list must also show which option a pointer or arrow key targets, even
when that option is not the one already selected. Base: `main` with #99.

## Decision

Use real borders on the moving switch thumb, radio dot and sliding tab bar.
Underline each filled score position rather than replacing the star: Rating
accepts custom icons. A checked menu radio had a zero-size inline dot. Give
it a block box and a border only in forced colors. MenuEntries also serves
ContextMenu and Menubar.

Outline highlighted options inside the row so the list cannot clip the mark.
Keep the selected check or dot independent. Select and the three menus
showed keyboard focus but lost pointer highlights. A scripted menu open
left a focus ring on hover, masking the loss in the first comparison.
Use the shared menu item outline for the pointer target and for the parent
of an open submenu. The keyboard focus rule still takes precedence. No
forced color adjustment opt-out is needed.

## Invariants

- With forced colors active, enabled and disabled choices remain visible
  without focus. A highlighted option differs from the same option at rest,
  and changing the radio choice changes the menu's indicator column.
  probe: `NO_COLOR=1 pnpm -C apps/docs test:stories choice-controls.stories ui/combobox.stories ui/autocomplete.stories ui/select.stories ui/dropdown-menu.stories ui/command-palette.stories`

## Verification

- `apps/docs/state-marks.mjs` compares equal-size screenshots in Chromium.
  Each comparison requires at least 16 pixels where an RGB channel changes
  by at least 64 on a 0 to 255 scale. This rejects one-step raster noise.
  The disabled controls mirror the live ones. Rating uses its readOnly prop.
- `receipts/evidence/forced-colors-states/base.txt`: with just the browser
  check, story and test setup applied to the base, all 28 comparisons found
  zero qualifying pixels. Seven stories failed, 26 passed (exit 1).
- `receipts/evidence/forced-colors-states/head.txt`: 33 passed (exit 0).
  Both transcripts omit the absolute checkout prefix. The command and exit
  lines are unchanged. The eight report-only color-contrast findings in
  Snapshot and Themes stories match the base.
- `packages/cypher/src/components/ui/dropdown-menu.stories.tsx`: the Mobile
  check clicks the trigger and hovers Open, then Rename. It requires Rename
  to be highlighted without matching `:focus-visible` before counting pixels.
  At 900 CSS pixels in both palettes, moving between the first two items
  changed 0 pixels on the base and 1,872 with the fix in each of DropdownMenu,
  Menubar and ContextMenu (whole popup, 1x). ContextMenu was opened after a
  mouse click on another control. When a right-click is the first action on
  the page, Chromium draws the focus ring on that row in both builds. Arrow
  keys changed 1,960 on both builds. In Menubar the Export row alone changed
  from 0 to 936 pixels when the pointer entered its submenu and left the
  parent behind.
- `.github/workflows/quality.yml` runs `pnpm -C apps/docs test:stories`.
  Its existing setup loads the new checks after the ordinary story assertions.
- `packages/cypher/src/stories/choice-controls.stories.tsx`: separate light
  and dark forced-color captures at 375 and 900 CSS pixels confirmed the
  enabled and disabled marks. Tab, Space, arrow keys and Enter selected
  Alerts, Second, History and 3 of 5. The popup captures show the outline
  and check or dot on separate rows and on the same row.

## Accepted risks

- Chromium emulation is not a Windows test. Real system palettes can differ.
- Only forced colors change. The inline radio dot is also missing in ordinary
  colors on the base. Fixing that separately needs an ordinary visual review.
- An outline cannot repair an existing clipped focus ring. No focus styles,
  scroll containers or tab order change here.

## Confidence

Separating pointer input from keyboard focus catches the original false
positive. Pixel counts detect a missing mark, not its meaning. Inspect the
selected and highlighted rows together in a real contrast theme.

## Reviewer Guidance

Open Visual Regression / Choice Controls / State Marks. Change the enabled
choices and compare the disabled set. In Select and Combobox, choose the
first option, reopen and point to the second without pressing a key. In
Dropdown Menu / Mobile, click Row actions and point to Rename before using
any keys. In Selections, move off the chosen radio and check the dot. In
Menubar, follow Ledger to Export to Markdown and check the open path.
