---
slice: forced-colors-focus
branch: fix/high-contrast-focus
pr: 0
repository: butshouldwe/cypher
created: '2026-12-24'
kind: fix
control:
  base: 3338098a95f58b5c70b26fcdc4bebee1c2198a62
  head: ff237813654fe32f673bc04aee7a04775c113f8e
  run: 'set -o pipefail; export NO_COLOR=1 pnpm_config_package_import_method=copy; git checkout -q ff237813654f -- apps/docs/vitest.config.ts apps/docs/story-setup.mjs && pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 && pnpm --filter ''@butshouldwe/cypher...'' build >/dev/null 2>&1 && pnpm -C apps/docs test:stories ui/button.stories.tsx ui/slider.stories.tsx media/gallery.stories.tsx ai/chat.stories.tsx stretch/swipe-stage.stories.tsx charts/cypher-line-chart.stories.tsx 2>&1 | awk ''/^   ×|^AssertionError|^ Test Files|^      Tests |^[0-9]+ stories;|^axe /'''
  base_transcript: receipts/evidence/forced-colors-focus/base.txt
  head_transcript: receipts/evidence/forced-colors-focus/head.txt
files:
  - .changeset/forced-colors-focus.md
  - apps/docs/story-setup.mjs
  - apps/docs/vitest.config.ts
  - packages/cypher/src/components/ai/chat/tool.tsx
  - packages/cypher/src/components/media/gallery.variants.ts
  - packages/cypher/src/components/stretch/swipe-stage.variants.ts
  - packages/cypher/src/components/ui/slider.variants.ts
  - packages/cypher/src/diagrams/diagram-node.tsx
  - packages/cypher/src/styles.css
  - receipts/2026-12-24--forced-colors-focus.md
  - receipts/evidence/forced-colors-focus/base.txt
  - receipts/evidence/forced-colors-focus/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: forced-colors-focus
    run: 'set -o pipefail; export NO_COLOR=1 pnpm_config_package_import_method=copy; git checkout -q ff237813654f -- apps/docs/vitest.config.ts apps/docs/story-setup.mjs && pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 && pnpm --filter ''@butshouldwe/cypher...'' build >/dev/null 2>&1 && pnpm -C apps/docs test:stories ui/button.stories.tsx ui/slider.stories.tsx media/gallery.stories.tsx ai/chat.stories.tsx stretch/swipe-stage.stories.tsx charts/cypher-line-chart.stories.tsx 2>&1 | awk ''/^   ×|^AssertionError|^ Test Files|^      Tests |^[0-9]+ stories;|^axe /'''
    transcript: receipts/evidence/forced-colors-focus/head.txt
---

## Interpretation

A keyboard user needs to see which control has focus when the browser removes
shadows in forced colors. This fix for butshouldwe/cypher concerns focus, not
selection or checked states. Ordinary themes keep their existing rings.

## Decision

Use a system-color outline outside Tailwind's layers. A base-layer rule would
lose to the utility that suppresses native outlines. A per-component opt-in
would leave the next control vulnerable to the same mistake.

The hidden range input signals focus on its visible Slider thumb. Gallery,
Tool and SwipeStage draw inward to avoid clipping. Gallery pairs CanvasText
with Canvas because images keep their own colors. Only the decorative edge
opts out of color adjustment. Movable SVG nodes use a layered outline reset
instead of an inline one. The idle scene yields to focus underneath it, and
the pause button draws its ring inside its own surface.

## Invariants

- In Chromium with forced colors emulated, Tab reaches a solid outline at least
  two CSS pixels wide in six story files. The Gallery tile, the Tool header and
  the SwipeStage scroller use an inward offset.
  probe: `pnpm -C apps/docs test:stories ui/button.stories.tsx ui/slider.stories.tsx media/gallery.stories.tsx ai/chat.stories.tsx stretch/swipe-stage.stories.tsx charts/cypher-line-chart.stories.tsx`

## Verification

- `apps/docs/story-setup.mjs`: the control command puts this file and
  `apps/docs/vitest.config.ts` on a clean copy of the pinned base, installs
  frozen dependencies, builds Cypher and runs six story files. The transcripts
  show selected output and keep the runner's exit status. On the base, 6 of 51
  tests fail because the outline style is `none`. On `control.head` all 51
  pass. The only later commit adds this receipt and its evidence. The sweeps
  below ran before the changelog note was rewrapped, and no other file has
  changed since.
- `packages/cypher/src/styles.css`: a separate Chromium sweep at 900 by 800 in
  light forced colors opened the same 655 public stories on both builds. It
  pressed Tab until focus left the story or came back to an element in a focus
  loop, and reached the same 2,555 stops on each. The longest path has 96.
  A stop counts as visible when at least 24 pixels within 6px of the target's
  edges change by a contrast ratio of 3:1 or more between a focused and a
  blurred picture. For a hidden range input the target is its thumb. Base: 161
  stops. Head: all 2,555, with a minimum of 72 pixels. No story failed to load.
- `packages/cypher/src/styles.css`: the same walk in ordinary colors, over 67
  stories that show the changed components. All 280 stops keep the same outline,
  offset, shadow and count of changed pixels on both builds.
- `packages/cypher/src/styles.css`: in the built `dist/styles.css` the rule
  sits at the top level, outside every layer.
- `apps/docs/vitest.config.ts`: the full story run passes all 669 tests. Its
  report-only axe audit lists 26 findings. In the six control files the one
  finding, scrollable-region-focusable in Reasoned, is the same on both builds.

## Accepted risks

- The fallback also covers an application's own controls when it loads this
  stylesheet. Unlayered application CSS can still override it.
- The pixel count screens for missing feedback. It does not prove that a ring
  is complete, and a tooltip can also change edge pixels. The story tests check
  the outline itself.
- A scrolling box still cuts the ring on some sides, for example round a field
  in Dialog and a thumbnail in LightboxV2. The base cuts the ordinary ring the
  same way. This change does not address it.

## Confidence

The browser tests and the sweep use Chromium emulation, not a Windows contrast
theme. The sweep covers what Tab reaches in each story as it loads, not every
state that other keys can open.

## Reviewer Guidance

Run the control above, then Tab to the Slider thumb, the first Gallery tile,
the Tool header in Reasoned, the SwipeStage group and the line chart with its
tooltip. Check the inside edges against the image and the viewport. Compare
ordinary themes with `pnpm visual:check` against the base commit.
