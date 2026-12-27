---
slice: compact-components
branch: feat/compact-components
pr: 0
repository: butshouldwe/cypher
created: '2026-12-27'
kind: feature
files:
  - .changeset/compact-components.md
  - packages/cypher/src/components/ai/chat/prompt-input.tsx
  - packages/cypher/src/components/ai/chat/reasoning.tsx
  - packages/cypher/src/components/ai/citation-card.variants.ts
  - packages/cypher/src/components/experimental/comparison-bout.tsx
  - packages/cypher/src/components/experimental/price-anatomy.variants.ts
  - packages/cypher/src/components/experimental/review-scorecard.tsx
  - packages/cypher/src/components/expressive/refrain.variants.ts
  - packages/cypher/src/components/stretch/file-upload.tsx
  - packages/cypher/src/components/stretch/inline-edit.tsx
  - packages/cypher/src/components/stretch/kanban.tsx
  - packages/cypher/src/components/stretch/pdf-viewer.tsx
  - packages/cypher/src/components/stretch/tag-input.tsx
  - packages/cypher/src/components/stretch/timeline.variants.ts
  - packages/cypher/src/components/teaching/checkpoint.tsx
  - packages/cypher/src/components/teaching/playground.tsx
  - packages/cypher/src/components/teaching/walkthrough.tsx
  - packages/cypher/src/components/ui/alert.stories.tsx
  - packages/cypher/src/components/ui/alert.variants.ts
  - packages/cypher/src/components/ui/autocomplete.variants.ts
  - packages/cypher/src/components/ui/button.variants.ts
  - packages/cypher/src/components/ui/callout.variants.ts
  - packages/cypher/src/components/ui/combobox.variants.ts
  - packages/cypher/src/components/ui/command-palette.variants.ts
  - packages/cypher/src/components/ui/date-picker.variants.ts
  - packages/cypher/src/components/ui/drawer.variants.ts
  - packages/cypher/src/components/ui/menu.variants.ts
  - packages/cypher/src/components/ui/popover.variants.ts
  - packages/cypher/src/components/ui/prose.variants.ts
  - packages/cypher/src/components/ui/select.variants.ts
  - packages/cypher/src/components/ui/sidebar.variants.ts
  - packages/cypher/src/components/ui/toast.variants.ts
  - packages/cypher/src/components/ui/tree-view.variants.ts
  - packages/cypher/src/styles.css
  - receipts/2026-12-27--compact-components.md
  - receipts/evidence/compact-components/story.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: compact-copy
    run: "set -o pipefail; VITEST_STORYBOOK=true pnpm -C apps/docs exec vitest run alert.stories.tsx --maxWorkers=1 2>&1 | awk '/Test Files|Tests  /'"
    transcript: receipts/evidence/compact-components/story.txt
---

## Interpretation

Step two of butshouldwe/cypher#66 makes dense component text respond to the
compact scale introduced in #117. The scope is component copy, not a change
to the themes or to the display scale.

## Decision

Use the compact size and leading with each slot’s old values as fallbacks.
Keep the local face, weight, tracking and case. Glyphs, avatar initials,
container-relative type and the Prose heading ladder are not dense body text.
The shared field rule keeps the old size as a minimum on coarse pointers,
including InlineEdit’s read state. Repeating the rule in utility strings put
PromptInput over its size budget. No limit changed.

Keep the PDF fallback link’s touch leading and size floor. Less side padding
on small screens gives the larger HUD message room without another line.
The upload prompt reserves its former line height on touch. Sidebar rows
use the theme’s touch minimum even outside the drawer.

## Invariants

- Alert copy keeps its original size and leading without the role and takes
  both values when the theme supplies them. The browser needs Chromium.
  probe: `VITEST_STORYBOOK=true pnpm -C apps/docs exec vitest run alert.stories.tsx --maxWorkers=1`

## Verification

- `packages/cypher/src/components/ui/alert.stories.tsx`: Compact Copy failed
  before the migration at 14.4px instead of 16px. All nine Alert stories passed
  after it. Selected output: `receipts/evidence/compact-components/story.txt`.
- `packages/cypher/src/styles.css`: compared specimens at 375 and 1200 CSS px
  in Chromium and WebKit across the ten toolbar themes, HUD and the four flat
  scales against `f02a20731f0841bf6f0ff9b515337bbb65ccd510`.
  The first comparison caught a new line in the narrow HUD PDF fallback.
  After the padding change the specimens had no new wrapping, clipping or
  overlap. The two-line large Button fit. Coarse-pointer field minima stayed
  at 15.2px for PromptInput and InlineEdit, 14.4px for TagInput.

## Accepted risks

- Coarse-pointer emulation checks computed sizes, not focus zoom on a device.
  The previous minima can still fall below 16px. A custom scale can change
  line breaks in consumer content.
- The comparison uses short examples and isolated slots for floating surfaces.
  The PDF example exposes fallback content rather than testing a PDF plug-in.

## Confidence

The browser assertions distinguish an absent role from an explicit override.
Measurements cover the specimens, not every locale or content length.

## Reviewer Guidance

Compare the small and large scales, particularly HUD at phone width and the
four themes where body and compact coincide. Check the notification title and
body hierarchy. Only a maintainer can approve visual differences.
