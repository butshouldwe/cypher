---
slice: dialog-layers
branch: fix/dialog-layers
pr: 0
repository: butshouldwe/cypher
created: '2026-12-26'
kind: fix
control:
  base: cb937d0584793363a1961e4034e60e71017b0630
  head: 66605074906b3a8bdd4adbe97ef0ee6ab7c45243
  run: 'set -o pipefail; NO_COLOR=1 pnpm -C apps/docs test:stories ui/dialog.stories 2>&1 | awk ''/^   ×|Dialog covers the page suggestion|expected false|^ Test Files|^      Tests |^[0-9]+ stories;|^axe /'''
  base_transcript: receipts/evidence/dialog-layers/base.txt
  head_transcript: receipts/evidence/dialog-layers/head.txt
files:
  - .changeset/dialog-layers.md
  - packages/cypher/src/components/ai/tool-call-timeline.variants.ts
  - packages/cypher/src/components/expressive/bloom-menu.tsx
  - packages/cypher/src/components/expressive/orbit-cloud.tsx
  - packages/cypher/src/components/expressive/refrain.variants.ts
  - packages/cypher/src/components/expressive/reveal.variants.ts
  - packages/cypher/src/components/media/lightbox.variants.ts
  - packages/cypher/src/components/stretch/cypher-map.tsx
  - packages/cypher/src/components/stretch/swipe-stage.variants.ts
  - packages/cypher/src/components/stretch/tag-input.tsx
  - packages/cypher/src/components/stretch/timeline.variants.ts
  - packages/cypher/src/components/ui/calendar.variants.ts
  - packages/cypher/src/components/ui/command-palette.stories.tsx
  - packages/cypher/src/components/ui/command-palette.variants.ts
  - packages/cypher/src/components/ui/dialog.stories.tsx
  - packages/cypher/src/components/ui/dialog.variants.ts
  - packages/cypher/src/components/ui/drawer.variants.ts
  - packages/cypher/src/components/ui/scroll-progress.tsx
  - packages/cypher/src/components/ui/tabs.variants.ts
  - packages/cypher/src/styles.css
  - receipts/2026-12-26--dialog-layers.md
  - receipts/evidence/dialog-layers/base.txt
  - receipts/evidence/dialog-layers/head.txt
  - receipts/evidence/dialog-layers/palette-base.txt
  - receipts/evidence/dialog-layers/palette-head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: dialog-layers
    run: 'set -o pipefail; NO_COLOR=1 pnpm -C apps/docs test:stories ui/dialog.stories 2>&1 | awk ''/^   ×|Dialog covers the page suggestion|expected false|^ Test Files|^      Tests |^[0-9]+ stories;|^axe /'''
    transcript: receipts/evidence/dialog-layers/head.txt
  - name: palette-layers
    run: 'set -o pipefail; NO_COLOR=1 pnpm -C apps/docs test:stories ui/command-palette.stories 2>&1 | awk ''/^   ×|CommandPalette covers the page suggestion|expected false|^ Test Files|^      Tests |^[0-9]+ stories;|^axe /'''
    transcript: receipts/evidence/dialog-layers/palette-head.txt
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
AlertDialog uses Dialog's backdrop styles. Drawer, CommandPalette and
Lightbox each need the same modal marker on their own backdrop. Lightbox
keeps its original theme hook; its frame and gesture handlers do not change.

While the backdrop exists, return the page progress bar to normal fixed
paint order. Hide the portalled idle scene together with its pause button:
keyboard focus cannot reach that control behind a modal. Raising the modal
instead could strand a portalled menu beneath its own trigger.

## Invariants

- The sheet wins at the page suggestion's centre. On the unobstructed page
  and inside the sheet, the suggestion wins over the following paragraph.
  probe: `pnpm -C apps/docs test:stories ui/dialog.stories`
- Ctrl+K from an open list focuses search. The palette receives the hit
  where the suggestion was clickable before the shortcut.
  probe: `pnpm -C apps/docs test:stories ui/command-palette.stories`

## Verification

- `receipts/evidence/dialog-layers/base.txt`: the new story alone on the
  pinned base fails at “Dialog covers the page suggestion”. The other ten
  pass. To reproduce, copy just the changed Dialog story into a clean base
  checkout, install the frozen workspace, build Cypher and run the probe.
- `receipts/evidence/dialog-layers/head.txt`: all 11 Dialog stories pass,
  with zero violations in 11 axe audits. The Quality workflow runs the
  Chromium story suite on pull requests. Both excerpts preserve the test
  exit code and omit environment-specific paths.
- `packages/cypher/src/styles.css`: separate built-package checks in Chromium
  at 375 and 1280 px compare each overlap with a contained control. The
  TagInput list and SwipeStage rail intercepted hits on the base. The map
  tooltip painted above the sheet but passed clicks through. All three
  stayed behind Dialog, Drawer and AlertDialog after the change. A second
  map pin stayed covered by the tooltip. Clicking an overlapping suggestion
  selected it both on the page and inside Dialog.
- `receipts/evidence/dialog-layers/palette-base.txt`: with the original
  Dialog fix but no palette marker, Above Suggestions failed at the hit
  assertion, after search received focus. Remove only `cy-modal-backdrop`
  from the palette backdrop in a test copy to reproduce it.
- `receipts/evidence/dialog-layers/palette-head.txt`: all seven palette
  stories passed. The same two report-only contrast findings in Snapshot
  and Themes appeared before and after, not in the overlap story.
- `packages/cypher/src/components/media/lightbox.variants.ts`: the additional
  checks cover both widths on Lightbox and CommandPalette. Before marking
  these backdrops, TagInput, the Refrain pause and the idle pause took hits.
  ScrollProgress and the idle scene painted on top. The unfocused Refrain
  memory and the isolated map tooltip already stayed behind. With the
  markers, all seven parts stayed behind both sheets. The viewer opened,
  closed, reopened and dismissed on release after a 200 px downward drag.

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
not every animation frame or a physical phone. The separate palette check
would fail even with the Dialog fix alone.

## Reviewer Guidance

Open Above Suggestions in the Dialog stories. The draft behind the sheet
must not cover it. Select the suggestion inside, dismiss with Escape and
check that the original draft still covers the paragraph below the field.
In Command Palette / Above Suggestions, press Escape and reopen with Ctrl+K.
In Lightbox, close a plate, reopen it and drag down to dismiss it.
