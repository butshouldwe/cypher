---
slice: theme-switcher-narrow
branch: fix/theme-switcher-narrow
pr: 0
repository: butshouldwe/cypher
created: '2026-12-28'
kind: fix
control:
  base: 9f0fe1b624a6967d02f211a12ba50eae8c007c7e
  head: d3913c6187b3887f8ff94f55c39f4b7ca670f70b
  run: 'set -o pipefail; node --test-name-pattern=^ThemeSwitcher apps/docs/visual/readability.check.mjs 2>&1 | awk "/^(picker|docs) [0-9]|^ℹ (tests|pass|fail) /"'
  base_transcript: receipts/evidence/theme-switcher-narrow/base.txt
  head_transcript: receipts/evidence/theme-switcher-narrow/head.txt
files:
  - .changeset/theme-switcher-narrow.md
  - apps/docs/.storybook/preview-head.html
  - apps/docs/visual/readability.check.mjs
  - packages/cypher/src/components/ui/theme-switcher.stories.tsx
  - packages/cypher/src/components/ui/theme-switcher.variants.ts
  - receipts/2026-12-28--theme-switcher-narrow.md
  - receipts/evidence/theme-switcher-narrow/base.txt
  - receipts/evidence/theme-switcher-narrow/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: picker
    run: 'set -o pipefail; node --test-name-pattern=^ThemeSwitcher apps/docs/visual/readability.check.mjs 2>&1 | awk "/^(picker|docs) [0-9]|^ℹ (tests|pass|fail) /"'
    transcript: receipts/evidence/theme-switcher-narrow/head.txt
---

## Interpretation

In butshouldwe/cypher the full picker should fit its parent, including a
narrow column on a desktop. The examples in #101 masked the problem on
phones. The docs page grew independently when its controls finished loading.

## Decision

Wrap the flex group rather than switching layouts at a screen breakpoint.
Cap the group radius so a pill border cannot run through the outer rows.
Raise keyboard focus above adjacent buttons. Keep the existing button order,
pressed states, compact variant and public API. Both examples use the default.

On the docs page, let just the controls wrapper scroll. At 375 pixels the
original table measured 630 pixels across. Hiding only the table in the
browser reduced page width from 671 to 375. Removing the example classes
alone would still leave a table wider than the available 295 pixels.

## Invariants

- The default choices fit 320, 375 and 768 pixel parents on a wide screen.
  The loaded docs page fits a 375 pixel viewport.
  probe: `node --test-name-pattern=^ThemeSwitcher apps/docs/visual/readability.check.mjs`
  red: `set -o pipefail; node --test-name-pattern=^ThemeSwitcher apps/docs/visual/readability.check.mjs 2>&1 | awk "/^(picker|docs) [0-9]|^ℹ (tests|pass|fail) /"` against the base preview
  expect: "picker 320: 6 choices outside"

## Verification

- `pnpm --dir apps/docs/visual --ignore-workspace install --frozen-lockfile`
  installs the browser tools. Run the candidate tests against each revision's
  preview in turn with `pnpm -C apps/docs dev` on port 6006. The preview
  needs the built Argus packages and the tests need Chromium.
- `receipts/evidence/theme-switcher-narrow/base.txt` records two failures.
  Six choices escaped the narrow parent and the docs page was 671 pixels wide.
  `receipts/evidence/theme-switcher-narrow/head.txt` records both passes.
- `node apps/docs/visual/core.check.mjs --readability` passed all 24 checks.
  A separate keyboard walk in Chromium used Tab across all ten buttons,
  Shift+Tab back, all four arrows without changing selection or focus,
  and Enter and Space to choose themes. Each choice became the only pressed
  button. The keyboard ring stayed visible at row edges.
- `packages/cypher/src/components/ui/theme-switcher.stories.tsx` was also checked
  with the example class cleared on both revisions. At 375 pixels the default
  theme's page width fell from 730 to 375. At 1200 pixels, the full picker
  screenshots matched byte for byte in all 25 themes.

## Accepted risks

- Maintainers: the controls rule uses the Full story anchor and Storybook's
  controls table class. Renaming them can require a selector update. The
  loaded docs check covers the resulting page overflow, not table styling.
- The picker can grow taller. An application that clips its children or
  fixes the height to one row must allow space for the rows and focus ring.

## Confidence

Chromium and WebKit both showed whole labels in the tested parent widths
across 25 themes. The keyboard walk used Chromium with reduced motion.
These checks do not cover arbitrary consumer styles or device settings.

## Reviewer Guidance

Try the Full example in a narrow panel on a wide screen, then tab through
the rows. In Docs, wait for the prop controls, not the loading skeleton.
Only the table should scroll horizontally. No baseline changes are requested.
