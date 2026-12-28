---
slice: variants-lite
branch: perf/variants-lite
pr: 0
repository: butshouldwe/cypher
created: '2026-12-28'
files:
  - .changeset/variants-lite.md
  - packages/cypher/package.json
  - packages/cypher/src/components/ai/artifact-preview.variants.ts
  - packages/cypher/src/components/ai/citation-card.variants.ts
  - packages/cypher/src/components/ai/code-diff.variants.ts
  - packages/cypher/src/components/ai/message.variants.ts
  - packages/cypher/src/components/ai/streaming-text.variants.ts
  - packages/cypher/src/components/ai/thinking-indicator.variants.ts
  - packages/cypher/src/components/ai/token-usage-bar.variants.ts
  - packages/cypher/src/components/ai/tool-call-timeline.variants.ts
  - packages/cypher/src/components/ai/trace-viewer.variants.ts
  - packages/cypher/src/components/charts/chart-container.variants.ts
  - packages/cypher/src/components/experimental/price-anatomy.variants.ts
  - packages/cypher/src/components/expressive/border-beam.variants.ts
  - packages/cypher/src/components/expressive/compare.variants.ts
  - packages/cypher/src/components/expressive/gradient-field.variants.ts
  - packages/cypher/src/components/expressive/gradient-text.variants.ts
  - packages/cypher/src/components/expressive/marquee.variants.ts
  - packages/cypher/src/components/expressive/refrain.variants.ts
  - packages/cypher/src/components/expressive/reveal.variants.ts
  - packages/cypher/src/components/expressive/tilt-card.variants.ts
  - packages/cypher/src/components/layout/bleed.variants.ts
  - packages/cypher/src/components/layout/box.variants.ts
  - packages/cypher/src/components/layout/center.variants.ts
  - packages/cypher/src/components/layout/cluster.variants.ts
  - packages/cypher/src/components/layout/container.variants.ts
  - packages/cypher/src/components/layout/divided.variants.ts
  - packages/cypher/src/components/layout/elevation.variants.ts
  - packages/cypher/src/components/layout/flex.variants.ts
  - packages/cypher/src/components/layout/frame.variants.ts
  - packages/cypher/src/components/layout/grid.variants.ts
  - packages/cypher/src/components/layout/inline.variants.ts
  - packages/cypher/src/components/layout/rail.variants.ts
  - packages/cypher/src/components/layout/section.variants.ts
  - packages/cypher/src/components/layout/spacer.variants.ts
  - packages/cypher/src/components/layout/stack.variants.ts
  - packages/cypher/src/components/media/carousel.variants.ts
  - packages/cypher/src/components/media/gallery.variants.ts
  - packages/cypher/src/components/media/lightbox-v2.variants.ts
  - packages/cypher/src/components/media/lightbox.variants.ts
  - packages/cypher/src/components/media/media-frame.variants.ts
  - packages/cypher/src/components/stretch/swipe-stage.variants.ts
  - packages/cypher/src/components/stretch/timeline.variants.ts
  - packages/cypher/src/components/ui/accordion.variants.ts
  - packages/cypher/src/components/ui/alert.variants.ts
  - packages/cypher/src/components/ui/aspect-ratio.variants.ts
  - packages/cypher/src/components/ui/autocomplete.variants.ts
  - packages/cypher/src/components/ui/avatar.variants.ts
  - packages/cypher/src/components/ui/badge.variants.ts
  - packages/cypher/src/components/ui/blockquote.variants.ts
  - packages/cypher/src/components/ui/breadcrumb.variants.ts
  - packages/cypher/src/components/ui/button.variants.ts
  - packages/cypher/src/components/ui/calendar.variants.ts
  - packages/cypher/src/components/ui/callout.variants.ts
  - packages/cypher/src/components/ui/card.variants.ts
  - packages/cypher/src/components/ui/checkbox.variants.ts
  - packages/cypher/src/components/ui/combobox.variants.ts
  - packages/cypher/src/components/ui/command-palette.variants.ts
  - packages/cypher/src/components/ui/date-picker.variants.ts
  - packages/cypher/src/components/ui/dialog.variants.ts
  - packages/cypher/src/components/ui/drawer.variants.ts
  - packages/cypher/src/components/ui/empty-state.variants.ts
  - packages/cypher/src/components/ui/error-state.variants.ts
  - packages/cypher/src/components/ui/input.variants.ts
  - packages/cypher/src/components/ui/kbd.variants.ts
  - packages/cypher/src/components/ui/label.variants.ts
  - packages/cypher/src/components/ui/link.variants.ts
  - packages/cypher/src/components/ui/list.variants.ts
  - packages/cypher/src/components/ui/loading-state.variants.ts
  - packages/cypher/src/components/ui/menu.variants.ts
  - packages/cypher/src/components/ui/navigation-menu.variants.ts
  - packages/cypher/src/components/ui/pagination.variants.ts
  - packages/cypher/src/components/ui/popover.variants.ts
  - packages/cypher/src/components/ui/progress.variants.ts
  - packages/cypher/src/components/ui/prose.variants.ts
  - packages/cypher/src/components/ui/radio-group.variants.ts
  - packages/cypher/src/components/ui/scroll-area.variants.ts
  - packages/cypher/src/components/ui/select.variants.ts
  - packages/cypher/src/components/ui/separator.variants.ts
  - packages/cypher/src/components/ui/sidebar.variants.ts
  - packages/cypher/src/components/ui/skeleton.variants.ts
  - packages/cypher/src/components/ui/slider.variants.ts
  - packages/cypher/src/components/ui/switch.variants.ts
  - packages/cypher/src/components/ui/table.variants.ts
  - packages/cypher/src/components/ui/tabs.variants.ts
  - packages/cypher/src/components/ui/text.variants.ts
  - packages/cypher/src/components/ui/textarea.variants.ts
  - packages/cypher/src/components/ui/theme-switcher.variants.ts
  - packages/cypher/src/components/ui/toast.variants.ts
  - packages/cypher/src/components/ui/toggle-group.variants.ts
  - packages/cypher/src/components/ui/toolbar.variants.ts
  - packages/cypher/src/components/ui/tooltip.variants.ts
  - packages/cypher/src/components/ui/tree-view.variants.ts
  - packages/cypher/src/index.test.ts
  - packages/cypher/src/lib/tv.ts
  - packages/cypher/src/lib/variants.test.tsx
  - pnpm-lock.yaml
  - receipts/2026-12-28--variants-lite.md
  - receipts/evidence/variants-lite/slot.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: slot
    run: "cd packages/cypher && node --input-type=module -e 'import {button} from \"@butshouldwe/cypher/ui\"; const classes = button().label({className:\"gap-4\"}).split(\" \"); if (!classes.includes(\"gap-4\") || classes.includes(\"gap-2.5\")) throw Error(\"label override lost\"); console.log(\"label override wins\");'"
    transcript: receipts/evidence/variants-lite/slot.txt
---

## Interpretation

Reduce the cost of importing Cypher without changing what happens when a
caller overrides a class. Callers can use the exported recipes directly,
including slots that never pass through a React component.

## Decision

Use the lite entry of tailwind-variants 3.3 and remove the direct
`tailwind-merge` dependency. The full entry ships its own merge code, so
removing the optional peer alone would not remove that code. Share cnfast
across both layers. Keep standard Tailwind rules for recipe output and the
existing Cypher rules for component overrides. Applying the latter inside
recipes would change the shadow classes returned by flat Card and Frame.

Wrap the factory once, preserving its generic type and recipe metadata.
Reuse slot wrappers while the underlying slot map is the same. A direct
lite substitution leaves conflicting classes on public slots and on plain
recipes even when the React root still merges its own classes correctly.

## Invariants

- An override replaces the default gap on the exported Button label.
  Run after building Cypher. The control uses the same slots without merging.
  probe: `cd packages/cypher && node --input-type=module -e 'import {button} from "@butshouldwe/cypher/ui"; const classes = button().label({className:"gap-4"}).split(" "); if (!classes.includes("gap-4") || classes.includes("gap-2.5")) throw Error("label override lost"); console.log("label override wins");'`
  red: `cd packages/cypher && node --input-type=module -e 'import {button} from "@butshouldwe/cypher/ui"; import {tv} from "tailwind-variants/lite"; const classes = tv({slots:button.slots})().label({className:"gap-4"}).split(" "); if (!classes.includes("gap-4") || classes.includes("gap-2.5")) throw Error("label override lost"); console.log("label override wins");'`
  expect: "label override lost"

## Verification

- `packages/cypher/src/lib/variants.test.tsx` checks the Button and Badge
  roots, direct slot overrides and Stack. Bare lite failed the slot and
  Stack checks by leaving gap-2.5 and gap-8 in place respectively.
- `pnpm -C packages/cypher size --json` passed all 32 budgets. Against
  e30cc07a, Button via /ui went from 16,912 to 15,529 Brotli bytes and
  Badge from 14,448 to 13,025. The whole UI entry lost 1,250 bytes.
- `receipts/evidence/variants-lite/slot.txt` records the built UI entry.
  A separate local comparison exercised 93 recipes at both revisions.
  It matched 13,208 variant and slot outputs with 25 override inputs each,
  comparing class, className and the outer Cypher merge.

## Accepted risks

The comparison covers the recipe inventory and a finite override corpus,
not every possible string or future Tailwind extension. The adapter relies
on lite returning strings, empty values or ordinary slot maps and on the
recipe metadata being enumerable. Recheck both when upgrading the library.

## Confidence

The built outputs matched for the tested inputs. This is evidence for
class resolution, not a claim of faster rendering. The visual comparison
is separate because it needs the final committed head.

## Reviewer Guidance

Review the shared adapter and the tests first. The recipe files only
redirect an import. No public name or prop changes and no migration is
required. Check the visual report for the exact head before merging.
