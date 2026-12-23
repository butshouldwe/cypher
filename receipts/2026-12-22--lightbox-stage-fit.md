---
slice: lightbox-stage-fit
branch: fix/lightbox-stage-fit
pr: 0
repository: butshouldwe/cypher
created: '2026-12-22'
kind: fix
control:
  base: d970ec465b2411b8c2451e8f1e5eb3a647a15e6b
  head: 86d740d424fe7245456958c0e5b9e51cc021f41a
  run: 'set -o pipefail; export pnpm_config_package_import_method=copy; pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 && (cd packages/argus && node_modules/.bin/tsdown >/dev/null 2>&1) && git restore --source=86d740d424fe7245456958c0e5b9e51cc021f41a -- packages/cypher/src/components/media/lightbox-v2.stories.tsx packages/cypher/src/stories/plates.ts && cd apps/docs && VITEST_STORYBOOK=true node_modules/.bin/vitest run --reporter=tap-flat ../../packages/cypher/src/components/media/lightbox-v2.stories.tsx 2>/dev/null | awk "/^(not )?ok |expected [0-9]/"'
  base_transcript: receipts/evidence/lightbox-stage-fit/base.txt
  head_transcript: receipts/evidence/lightbox-stage-fit/head.txt
files:
  - receipts/evidence/lightbox-stage-fit/base.txt
  - receipts/evidence/lightbox-stage-fit/head.txt
  - .changeset/lightbox-stage-fit.md
  - packages/cypher/src/components/media/lightbox-v2.stories.tsx
  - packages/cypher/src/components/media/lightbox-v2.variants.ts
  - packages/cypher/src/stories/plates.ts
  - receipts/2026-12-22--lightbox-stage-fit.md
  - receipts/evidence/lightbox-stage-fit/stories.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: stories
    run: 'cd apps/docs && VITEST_STORYBOOK=true node_modules/.bin/vitest run --reporter=tap-flat ../../packages/cypher/src/components/media/lightbox-v2.stories.tsx'
    transcript: receipts/evidence/lightbox-stage-fit/stories.txt
---

## Interpretation

In butshouldwe/cypher#4 the image extends below the visible area at opening
zoom. Fitting the viewport is not enough: the caption, controls and filmstrip
consume space before the stage gets its share.

## Decision

Make the media slot a size container. Limit each image and video to the smaller
of 70vh and the stage height (100cqh). Only the image needs an important rule:
Argus sets its maximum height inline relative to an auto-sized frame. Keeping
that frame sized by its contents preserves the bounds used for gestures. The
rounded corners and shadow still belong to the picture. Argus stays unchanged.

## Invariants

- The decoded portrait fits inside all four stage edges at its natural ratio.
  This runs the story in Chromium after building the workspace dependencies.
  probe: `cd apps/docs && VITEST_STORYBOOK=true node_modules/.bin/vitest run --reporter=tap-flat ../../packages/cypher/src/components/media/lightbox-v2.stories.tsx`

## Verification

- `packages/cypher/src/components/media/lightbox-v2.stories.tsx`: with the new story and the skin at
  `c5d861125521add9e9d472ed2dab9ecf4ddbb1b5`, `env VITEST_STORYBOOK=true pnpm -C apps/docs exec vitest run --maxWorkers=1 lightbox-v2.stories.tsx`
  failed only Portrait: bottom 2468 exceeded 777.46875. All six passed with
  the new skin. The play function checks browser layout, not jsdom.
- `packages/cypher/src/components/media/lightbox-v2.variants.ts`: Chromium at 1440x900, bottom rail,
  one caption line. The stage was (56, 68, 1328, 720), in CSS pixels, on both
  runs. The 3296x2953 image went from (56, 68, 1327.98, 1189.80) to
  (368.41, 113, 703.16, 629.98). The 1200x1800 portrait went from
  (120, 68, 1200, 1800) to (510, 113, 420, 630). Bottom losses of 469.80
  and 1080 pixels both fell to zero.
- Tested those images, 1:3, square, 3:1, 3:2, a 96x64 image and a 720x1280
  video at 1440x900, 375x750 and 750x375. Bottom rail with one or two lines;
  left rail and single item with two lines. Phone landscape hides the rail.
  Chromium: 46 of 96 cases cropped before, none after. The video lost 6.03 px
  with two lines at 750x375 before. The small image stayed 96x64. All 84
  image cases also fit in WebKit. Video was checked in Chromium only.
- `packages/cypher/src/stories/plates.ts`: the first full test run flagged
  four color literals in the SVG in component TSX. Moved the identical image
  to the existing artwork module. All 60 token gate tests then passed.
- Double tap zoomed to 2.5x, a drag moved the portrait 80 px, and double tap
  restored the opening box. ArrowRight advanced on both revisions. Escape
  returned focus to the opening thumbnail in the new story.

## Accepted risks

- The skin requires CSS size containers. Zoomed media may still extend past
  the stage by design. Horizontal swipes did not page on either revision;
  adding swipe navigation would change the gesture contract.
- The existing Default play function looks for a hidden thumbnail on a short
  landscape screen. That lookup failed on both revisions at 750x375. The
  older Lightbox also clipped a portrait by 90.5 px there. Neither changed.

## Confidence

The browser checks cover the real portal, including the two-line caption on
short screens. Local screenshots are not a hosted Chromatic result.

## Reviewer Guidance

Compare the new Portrait border at phone and desktop widths. The four live
landscape examples now shrink when height limits them. The only snapshot,
Snapshot, draws its own static plate and had identical PNGs at all three sizes.
