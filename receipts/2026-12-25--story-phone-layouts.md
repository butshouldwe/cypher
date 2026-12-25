---
slice: story-phone-layouts
branch: fix/story-phone-layouts
pr: 0
repository: butshouldwe/cypher
created: '2026-12-25'
kind: fix
control:
  base: cc93822bff9512bde0bb6ddc15cf1e74372caa6f
  head: 2b075ad160f802d4b477fa1f9a28e564dacfb9bf
  run: 'grep -c "max-sm:grid-cols-1!" packages/cypher/src/stories/snapshot.tsx'
  base_transcript: receipts/evidence/story-phone-layouts/base.txt
  head_transcript: receipts/evidence/story-phone-layouts/head.txt
files:
  - apps/docs/src/Themes.mdx
  - packages/cypher/src/components/experimental/experimental.stories.tsx
  - packages/cypher/src/components/ui/dialog.stories.tsx
  - packages/cypher/src/components/ui/theme-switcher.stories.tsx
  - packages/cypher/src/stories/snapshot.tsx
  - receipts/2026-12-25--story-phone-layouts.md
  - receipts/evidence/story-phone-layouts/base.txt
  - receipts/evidence/story-phone-layouts/head.txt
  - receipts/evidence/story-phone-layouts/widths.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: story-phone-layouts
    run: 'grep -c "max-sm:grid-cols-1!" packages/cypher/src/stories/snapshot.tsx'
    transcript: receipts/evidence/story-phone-layouts/head.txt
---

## Interpretation

Five Storybook examples did not fit a phone. The page scrolled sideways, dialog
text ran past its box, and variant labels broke into one letter per line. Only
stories, their shared layout helper and one guide page change. No component,
token or export changes, so there is no changeset.

## Decision

- Theme Switcher: the example wraps its ten names below the `lg` width.
- Dialog: `Gallery` gains an opt-in `stackOnMobile`, used by this story only.
- Variant grids: `PropMatrix` stacks its columns below `sm` and repeats the
  column name in each cell, because the header row is hidden there.
- Themes guide: the wide comparison table scrolls inside a named region that
  the keyboard can reach.
- Stay Card: the example's fixed width is capped to the viewport.

## Invariants

- Variant grids with columns stack on phones.
  probe: `grep -c "max-sm:grid-cols-1!" packages/cypher/src/stories/snapshot.tsx`
  red: `git show cc93822bff9512bde0bb6ddc15cf1e74372caa6f:packages/cypher/src/stories/snapshot.tsx | grep -c "max-sm:grid-cols-1!"` expect: "0"

This probe checks that the rule is present, not how it renders. The rendered
checks are below.

## Verification

- `receipts/evidence/story-phone-layouts/widths.txt` measures ten stories at 375
  and 390 pixels in all ten stable themes, on `main` and with this change. With
  the change no page is wider than the screen, no text is cut off and no word
  is broken. The three cut focus rings left on the Themes page are on
  Storybook's own code blocks, and `main` has the same three.
- `packages/cypher/src/stories/snapshot.tsx` is shared. All 65 stories in the
  twelve files that use its variant grid were measured at 375 pixels in three
  themes, before and after. Four improved, 61 did not change and none got worse.
- `apps/docs/visual/cli.mjs` compared 400 pictures at 1200 pixels across ten
  themes. All match.
- `apps/docs/package.json` script `test:stories` passed 37 tests in the six
  affected story files. Unit tests, lint, types and format also pass.

## Accepted risks

- `ThemeSwitcher` itself still draws its full form in one row, about 730 pixels
  wide. An app that shows it on a phone must wrap it, as the example now does,
  or use the compact form.
- Two Stay Card defects remain, because both need a component change. Its review
  scores overlap at desktop width, and the Retail Rate badge measures 4.33:1 in
  Daydream.
- Thirteen other stories in the same twelve files still scroll sideways or break
  words on a phone. They did before, and this change does not touch them.
- No automated test guards the phone layouts. The picture check runs at 1200
  pixels only.

## Confidence

High for the five layouts. They were measured in all ten themes, and viewed in a
light and a dark one.

## Reviewer Guidance

Open the Theme Switcher, Dialog and Badge snapshot stories and the Themes guide
at 375 pixels. In `PropMatrix`, check that each row keeps its heading and that
each stacked cell names its column.
