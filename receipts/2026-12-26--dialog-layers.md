---
slice: dialog-layers
branch: fix/dialog-layers
pr: 0
repository: butshouldwe/cypher
created: '2026-12-26'
kind: fix
control:
  base: cb937d0584793363a1961e4034e60e71017b0630
  head: HEAD
  run: 'pnpm -C apps/docs test:stories ui/dialog.stories'
  base_transcript: receipts/evidence/dialog-layers/base.txt
  head_transcript: receipts/evidence/dialog-layers/head.txt
files:
  - .changeset/dialog-layers.md
  - packages/cypher/src/components/ai/tool-call-timeline.variants.ts
  - packages/cypher/src/components/expressive/bloom-menu.tsx
  - packages/cypher/src/components/expressive/orbit-cloud.tsx
  - packages/cypher/src/components/expressive/refrain.variants.ts
  - packages/cypher/src/components/expressive/reveal.variants.ts
  - packages/cypher/src/components/stretch/cypher-map.tsx
  - packages/cypher/src/components/stretch/swipe-stage.variants.ts
  - packages/cypher/src/components/stretch/tag-input.tsx
  - packages/cypher/src/components/stretch/timeline.variants.ts
  - packages/cypher/src/components/ui/calendar.variants.ts
  - packages/cypher/src/components/ui/dialog.stories.tsx
  - packages/cypher/src/components/ui/dialog.variants.ts
  - packages/cypher/src/components/ui/drawer.variants.ts
  - packages/cypher/src/components/ui/scroll-progress.tsx
  - packages/cypher/src/components/ui/tabs.variants.ts
  - packages/cypher/src/styles.css
  - receipts/2026-12-26--dialog-layers.md
  - receipts/evidence/dialog-layers/base.txt
  - receipts/evidence/dialog-layers/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: dialog-layers
    run: 'set -o pipefail; NO_COLOR=1 pnpm -C apps/docs test:stories ui/dialog.stories 2>&1 | awk ''/^   ×|Dialog covers the page suggestion|^AssertionError|expected false|^ Test Files|^      Tests |^[0-9]+ stories;|^axe /'''
    transcript: receipts/evidence/dialog-layers/head.txt
---

## Interpretation

Issue #89 in butshouldwe/cypher concerns both paint and clicks. The table
header already stays behind the sheet. A map tooltip can cover text even
when a hit test returns the dialog, so click targets alone are insufficient.

## Decision

Use the table's local stacking context for components whose layers belong
inside them. Isolate the tab list, not the panels, and the map interior,
not every chart. Keep TagInput and Refrain free to overlap later siblings
until a modal backdrop covers the page. Exclude fields in the sheet itself.
AlertDialog uses Dialog's backdrop styles; Drawer has its own.

While the backdrop exists, return the page progress bar to normal fixed
paint order. Hide the portalled idle scene together with its pause button:
keyboard focus cannot reach that control behind a modal. Raising the modal
instead could strand a portalled menu beneath its own trigger.

## Invariants

- The sheet wins at the page suggestion's centre. On the unobstructed page
  and inside the sheet, the suggestion wins over the following paragraph.
  probe: `pnpm -C apps/docs test:stories ui/dialog.stories`

## Verification

- `receipts/evidence/dialog-layers/base.txt`: the new story alone on the
  pinned base fails at “Dialog covers the page suggestion”. The other ten
  pass. To reproduce, copy just the changed Dialog story into a clean base
  checkout, install the frozen workspace, build Cypher and run the probe.
- `receipts/evidence/dialog-layers/head.txt`: all 11 Dialog stories pass,
  with zero violations in 11 axe audits. The Quality workflow runs the
  Chromium story suite on pull requests. Both excerpts preserve the test
  exit code; the base filter drops an empty assertion heading.
- `packages/cypher/src/styles.css`: separate built-package checks in Chromium
  at 375 and 1280 px compare each overlap with a contained control. The
  TagInput list and SwipeStage rail intercepted hits on the base. The map
  tooltip painted above the sheet but passed clicks through. All three
  stayed behind Dialog, Drawer and AlertDialog after the change. A second
  map pin stayed covered by the tooltip. Clicking an overlapping suggestion
  selected it both on the page and inside Dialog.

## Accepted risks

- A stacking context also contains custom children. A child that needs to
  escape the component should use a portal. Toast and portalled popup
  ordering are unchanged. Explicit application stacking overrides and
  custom portal hosts are outside these checks.
- The backdrop rules require CSS `:has()` and the Cypher stylesheet.
  Hiding the idle scene does not stop its mounted effects.

## Confidence

The browser control distinguishes paint from targeting, including for
pointer-transparent parts. The checks cover settled overlays in Chromium,
not every animation frame or a physical phone.

## Reviewer Guidance

Open Above Suggestions in the Dialog stories. The draft behind the sheet
must not cover it. Select the suggestion inside, dismiss with Escape and
check that the original draft still covers the paragraph below the field.
