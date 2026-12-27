---
slice: badge-series
branch: feat/badge-series
pr: 0
repository: butshouldwe/cypher
created: '2026-12-27'
kind: feature
files:
  - .changeset/badge-series.md
  - packages/cypher/src/components/ui/badge-contrast.test.ts
  - packages/cypher/src/components/ui/badge.stories.tsx
  - packages/cypher/src/components/ui/badge.test.tsx
  - packages/cypher/src/components/ui/badge.tsx
  - packages/cypher/src/components/ui/badge.variants.ts
  - receipts/2026-12-27--badge-series.md
  - receipts/evidence/badge-series/before.txt
  - receipts/evidence/badge-series/series.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: series
    run: 'pnpm -C packages/cypher exec vitest run src/components/ui/badge --reporter=verbose'
    transcript: receipts/evidence/badge-series/series.txt
---

## Interpretation

Issue #53 in `butshouldwe/cypher` asks for a category label next to a chart.
The chart cycles after five colors. Accepting indices 5 through 7 would give
three pairs of categories the same color, so `series` stops at 4.

## Decision

A separate recipe shares the badge slots and dismiss target without applying
neutral status styles. Static classes map the zero-based index to the one-based
CSS variable. Only the story and tests import chart code. The dot and outline
use the unmodified hue. The soft wash uses 15% of it. Soft and outline text
use 40% hue and 60% ink; solid reverses that mix onto the fill with canvas text.

`series` requires a text or numeric child and excludes `tone`. It wins if both
reach the component from JavaScript. Existing badges can omit children, as
before. The public `badge()` status recipe keeps its existing options.

## Invariants

- A category uses the chart color at its index. Each emphasis meets AA for
  normal text in every registered theme. The status and dismiss tests still run.
  probe: `pnpm -C packages/cypher exec vitest run src/components/ui/badge --reporter=verbose`

## Verification

- `receipts/evidence/badge-series/before.txt` records the first mapping tests
  against `f02a20731f0841bf6f0ff9b515337bbb65ccd510`: six failures after
  the original 215 tests passed. `receipts/evidence/badge-series/series.txt`
  records the expanded suite. Both excerpts omit machine paths and warnings.
- `pnpm -C packages/cypher exec vitest run src/components/ui/badge --reporter=verbose`
  reported 875 series ratios across 25 themes. The minimum was 5.0927:1 on
  Daydream canvas, soft series 4. Solid and outline reached at least 5.5907:1.
  A 50% hue trial failed four cases, including Bubblegum at 4.0988:1.
- `pnpm -C packages/cypher typecheck` checked the exclusive props and label
  requirement. The first changed-file lint run rejected a shadowed variable
  and two-argument expect. The corrected run passed with warnings.
- `pnpm -C apps/docs test:stories ui/badge.stories` passed 12 stories with
  zero axe violations. In the Series story, Chromium and WebKit matched the
  five dots to SVG fills at 375 and 1200 CSS pixels for all three variants.
  The gallery shows the ten existing themes plus HUD. Switching one panel
  through the full registry checked all 25. Tab skipped the static badges.
  Chromium forced colors preserved all names and counts at phone width.
- `packages/cypher/src/components/ui/badge.stories.tsx`: Themes, Variants and
  Removable retained byte-identical Chromium story markup and screenshots at
  both widths. Review images include `series-chromium-soft-375.png`,
  `series-chromium-soft-1200.png` and `high-solid.png` outside Git.

## Accepted risks

- `BadgeProps` is now a union. A wrapper that used interface inheritance
  needs a type intersection instead. Callers must supply meaningful text;
  TypeScript does not reject an empty string. Custom palettes need their own
  contrast checks.

## Confidence

The contrast calculation reads the recipe's weights and generated theme data.
Browser checks covered the standard canvas. Forced colors used emulation,
not a physical Windows display or a screen reader.

## Reviewer Guidance

Open Primitives / Badge / Series and switch the variant control. Compare the
first dot with the first slice, then check Sales on Bubblegum and Daydream.
The label must stay readable without relying on the dot.
