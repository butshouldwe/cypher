---
slice: readability-fixes
branch: fix/readability-fixes
pr: 0
repository: butshouldwe/cypher
created: '2026-12-28'
kind: fix
control:
  base: bb6f4adb6c0801b793f2c968b7b9f99ff8b21d2c
  head: 453f8ebd0d0ba19b97a56860ae0c3d1bc30cecbd
  run: 'set -o pipefail; node apps/docs/visual/readability.check.mjs 2>&1 | awk "/^(parents|selected|scores|retail|weekends|code):|^ℹ (tests|pass|fail) /"'
  base_transcript: receipts/evidence/readability-fixes/base.txt
  head_transcript: receipts/evidence/readability-fixes/head.txt
files:
  - .changeset/readability-fixes.md
  - apps/docs/visual/core.check.mjs
  - apps/docs/visual/readability.check.mjs
  - packages/cypher/src/components/experimental/deal-badge.tsx
  - packages/cypher/src/components/experimental/stay-card.tsx
  - packages/cypher/src/components/ui/calendar.variants.ts
  - packages/cypher/src/components/ui/prose.variants.ts
  - receipts/2026-12-28--readability-fixes.md
  - receipts/evidence/readability-fixes/base.txt
  - receipts/evidence/readability-fixes/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: readability
    run: 'set -o pipefail; node apps/docs/visual/readability.check.mjs 2>&1 | awk "/^(parents|selected|scores|retail|weekends|code):|^ℹ (tests|pass|fail) /"'
    transcript: receipts/evidence/readability-fixes/head.txt
---

## Interpretation

A single selected weekend date can disappear into its fill in Calendar and
DatePicker. The other reading problems in `butshouldwe/cypher` affect weekends
within a range, review scores and retail badges in StayCard, and code in Prose.

## Decision

Keep muted weekend ink off enabled selections, including dates from adjacent
months. Inside a range, use normal ink for enabled in-month weekends. Keep the
selected accent pair on hover and underline the number instead of darkening
its background. With just the foreground corrected, hover still fell as low
as 3.12:1 in Blood Cathedral. The outside-month weekday already used the
selected foreground, so its rule needs no change.

StayCard stacks the score rows when it places them beside the price chart.
This leaves standalone ReviewScorecard sizing alone. Inline size containment
would remove its contribution to a shrink-to-fit parent's width. Give only
the retail badge an opaque raised surface so it can sit over a photo.

Pair Prose code surfaces with the code foreground and underline linked code.
Block code inherits from the preformatted block so highlighted tokens retain
their own colors. The plain CSS class did not reproduce the mismatch.

## Invariants

- Enabled selections use the weekday selection foreground. Measured text
  reaches 4.5:1. Review scores fit and standalone widths stay intact.
  probe: `node apps/docs/visual/readability.check.mjs`
  red: `set -o pipefail; node apps/docs/visual/readability.check.mjs 2>&1 | awk "/^(parents|selected|scores|retail|weekends|code):|^ℹ (tests|pass|fail) /"` against the base preview
  expect: "selected: 525/575 failed; worst 1.02:1"

## Verification

- `pnpm --dir apps/docs/visual --ignore-workspace install --frozen-lockfile`
  installed the browser tools. Run the same test file from the candidate
  against each local preview in turn, with `pnpm -C apps/docs dev` on 6006.
  No preview is required for the default visual harness unit tests.
- `receipts/evidence/readability-fixes/base.txt` records five failures and
  one passing width control on bb6f4adb6c0801b793f2c968b7b9f99ff8b21d2c.
  `receipts/evidence/readability-fixes/head.txt` records six passes after
  the change. `node apps/docs/visual/core.check.mjs --readability` passed
  all 22 checks with the preview running.
- `apps/docs/visual/readability.check.mjs` measures 25 themes in Chromium.
  Of 575 selected samples, 525 lost the expected ink and 523 fell below
  4.5:1 before. None failed after. Saturday and Sunday cover single dates,
  hover, keyboard focus, start only, one-day ranges and both ends. The test
  also covers selected August dates on July's grid and the Sunday that opens
  in DatePicker. The minimum rose from 1.02:1 to 5.06:1. On the band, July
  11 and 12 rose from a minimum of 3.95:1 to 6.73:1.
- `packages/cypher/src/components/experimental/stay-card.tsx` now fits at
  375, 390, 640, 768, 1024, 1200 and 1440 px. At the last four widths the
  score overlap fell from 6.5 px to zero. Standalone still shows two columns
  from 640 px. Block and flex widths stayed 600 px; fit-content, inline-flex
  and auto-track grid widths stayed 264 px in the Core example.
- `packages/cypher/src/components/experimental/deal-badge.tsx` now isolates
  retail text in all themes. Daydream was the only plain surface below 4.5:1
  (4.33:1). Separate pixel checks on light and dark photos and the plain
  surface check found a combined minimum of 4.69:1 after the change.
- `packages/cypher/src/components/ui/prose.variants.ts` raised the minimum
  across seven inline contexts and two block cases from 1.01:1 to 9.06:1.
  The test checks the link underline and a colored token. A separate plain
  CSS paragraph check measured at least 8.78:1 both ways.

## Accepted risks

- Maintainers: unselected dates outside the month retain their colors. For
  July 28 to August 4 on July's grid, 29 of 75 enabled August 1-3 samples
  remained below 4.5:1 (minimum 3.37:1).
- The card can get taller. Its column override targets the scorecard's direct
  grid child. The browser test covers that coupling with the supplied labels,
  not arbitrary translations or changes to the fonts.

## Confidence

The checks compare rendered boxes and composite computed background colors
in Chromium. They do not model background textures or verify other engines.
The photo checks sample rendered pixels separately from the six tests.

## Reviewer Guidance

Check the single Saturday, Sunday in DatePicker, selected hover underline,
price chart alignment and Field Systems code. Review the visual differences
before accepting any pictures. This change updates no baselines.
