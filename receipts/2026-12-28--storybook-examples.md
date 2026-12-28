---
slice: storybook-examples
branch: fix/storybook-examples
pr: 0
repository: butshouldwe/cypher
created: '2026-12-28'
kind: fix
control:
  base: ddd2d9b687f19300ae13cdcc144ba81a6ea5f735
  head: 67680b245451c577ef366cf7a9eae42ddd8c1983
  run: 'set -o pipefail; node apps/docs/visual/examples.check.mjs 2>&1 | awk "/^(phone|disabled) |^ℹ (tests|pass|fail) /"'
  base_transcript: receipts/evidence/storybook-examples/base.txt
  head_transcript: receipts/evidence/storybook-examples/head.txt
files:
  - apps/docs/visual/core.check.mjs
  - apps/docs/visual/examples.check.mjs
  - packages/cypher/src/components/ui/alert.stories.tsx
  - packages/cypher/src/components/ui/aspect-ratio.stories.tsx
  - packages/cypher/src/components/ui/badge.stories.tsx
  - packages/cypher/src/components/ui/card.stories.tsx
  - packages/cypher/src/components/ui/combobox.stories.tsx
  - packages/cypher/src/components/ui/command-palette.stories.tsx
  - packages/cypher/src/components/ui/dropdown-menu.stories.tsx
  - packages/cypher/src/components/ui/label.stories.tsx
  - packages/cypher/src/components/ui/list.stories.tsx
  - packages/cypher/src/components/ui/select.stories.tsx
  - packages/cypher/src/components/ui/table.stories.tsx
  - receipts/2026-12-28--storybook-examples.md
  - receipts/evidence/storybook-examples/base.txt
  - receipts/evidence/storybook-examples/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: examples
    run: 'set -o pipefail; node apps/docs/visual/examples.check.mjs 2>&1 | awk "/^(phone|disabled) |^ℹ (tests|pass|fail) /"'
    transcript: receipts/evidence/storybook-examples/head.txt
---

## Interpretation

The examples in butshouldwe/cypher need to fit a phone and describe disabled
items as disabled. This changes Storybook and its checks only. The package,
its colors and its public API stay unchanged.

## Decision

The centered canvas can grow to the width of a fixed specimen. Cap those
examples to the viewport minus the two gutters. Stack the ratio and badge
comparisons on phones. Keep status words whole and let Table's existing
focusable wrapper own horizontal scrolling.

Give static popup rows the roles of the live items and matching parent roles.
Keep the keyboard stops on the scroll surfaces. Native selects would replace
the very slots these snapshots illustrate. In both Label examples, associate
the archived label with a visible disabled Input using a unique ID.

## Invariants

- At 375 pixels the affected pages fit, and status words stay on one line.
  Disabled options and actions are discoverable by role and name. The archived
  field has its own disabled control. With Storybook running on port 6006:
  probe: `node apps/docs/visual/examples.check.mjs`

## Verification

- `apps/docs/visual/examples.check.mjs` runs against a local Storybook iframe.
  Install the separate visual dependencies as described in the visual guide.
  Run the same test file against each build. The base lacks the new test;
  use the test from this change against the unmodified base preview.
- `receipts/evidence/storybook-examples/base.txt` records 23 failures:
  eleven excess page widths, two broken-word cases and ten missing disabled
  states. The table theme gallery alone broke 75 status words.
- `receipts/evidence/storybook-examples/head.txt` records 23 passes.
  The additional phone sweep covered 73 stories across ten toolbar themes.
  Tab and ArrowRight reached and scrolled all 30 overflowing table wrappers
  in the Core phone check without moving the page horizontally.
- `apps/docs/.storybook/preview.ts` supplies the toolbar themes. With Core at
  1280 pixels, axe-core 4.12.1 reported 59 violation nodes across 34 visual
  regression stories before and three after. The 56 removed nodes belong to
  Combobox (11), Select (11), Command Palette (22), Dropdown Menu (11) and
  Label (one). No axe rule or target was excluded from the canvas audit.

## Accepted risks

- The popup snapshots are static illustrations, not additional operating
  widgets. Their interactive stories still demonstrate keyboard selection.
- The three existing contrast findings in the AI snapshot are out of scope.
  The Label pictures change intentionally because the field is now visible.

## Confidence

The phone and role tests fail against the previous stories and pass against
this revision. They do not certify untested viewports or replace visual review.

## Reviewer Guidance

Compare the Badge emphasis labels and the Table themes at 375 pixels. Tab to
a wide ledger, scroll with the arrow keys, and check that the page stays still.
Review the archived field in Label and in the composed text-entry capture.
