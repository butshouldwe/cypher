---
slice: menu-radio-dot
branch: fix/menu-radio-dot
pr: 0
repository: butshouldwe/cypher
created: '2026-12-25'
kind: fix
control:
  base: 9df70d79e3d12ee41abbca7eaebdf66a2cfd18bc
  head: 505950ef8be47225a357a8f9e16791e90d5ba256
  run: 'set -o pipefail; export NO_COLOR=1 pnpm_config_package_import_method=copy; git checkout -q 505950ef8be4 -- apps/docs/state-marks.mjs && pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 && pnpm --filter ''@butshouldwe/cypher...'' build >/dev/null 2>&1 && pnpm -C apps/docs test:stories ui/dropdown-menu.stories ui/menu-entries.stories 2>&1 | awk ''/^   ×|^AssertionError|^ Test Files|^      Tests |^[0-9]+ stories;|^axe /'''
  base_transcript: receipts/evidence/menu-radio-dot/base.txt
  head_transcript: receipts/evidence/menu-radio-dot/head.txt
files:
  - .changeset/menu-radio-dot.md
  - apps/docs/state-marks.mjs
  - packages/cypher/src/components/ui/menu-entries.tsx
  - receipts/2026-12-25--menu-radio-dot.md
  - receipts/evidence/menu-radio-dot/base.txt
  - receipts/evidence/menu-radio-dot/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: menu-radio-dot
    run: 'set -o pipefail; export NO_COLOR=1 pnpm_config_package_import_method=copy; git checkout -q 505950ef8be4 -- apps/docs/state-marks.mjs && pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 && pnpm --filter ''@butshouldwe/cypher...'' build >/dev/null 2>&1 && pnpm -C apps/docs test:stories ui/dropdown-menu.stories ui/menu-entries.stories 2>&1 | awk ''/^   ×|^AssertionError|^ Test Files|^      Tests |^[0-9]+ stories;|^axe /'''
    transcript: receipts/evidence/menu-radio-dot/head.txt
---

## Interpretation

DropdownMenu, ContextMenu and Menubar already tell assistive technology
which radio row is checked. A sighted reader needs to see that choice even
when the pointer highlights a different row. Base: `main` with #104.

## Decision

Give the empty dot a block box in all color modes. Its inline box ignored
both dimensions. Keep the existing size, radius, color, centering and
forced-colors border. The three menus share this renderer.

## Invariants

- Changing the radio choice changes the same row's indicator pixels in
  ordinary colors and in light and dark forced colors.
  probe: `NO_COLOR=1 pnpm -C apps/docs test:stories ui/dropdown-menu.stories ui/menu-entries.stories`

## Verification

- `apps/docs/state-marks.mjs` compares only the first radio row's tick column
  with the pointer over that row both times. At least 16 pixels must differ by
  at least 64 in an RGB channel. The ordinary comparison runs before emulation.
  `.github/workflows/quality.yml` runs the story suite with this setup.
- `receipts/evidence/menu-radio-dot/base.txt`: applying only the test change
  to the base failed Selections with zero qualifying pixels (exit 1).
  `receipts/evidence/menu-radio-dot/head.txt`: all seven stories passed
  (exit 0). Both transcripts are filtered to failed stories, assertion
  errors, totals and axe lines. Both reported the same two axe
  color-contrast findings in Snapshot and Themes.
- `docs/VISUAL-CHECK.md`: the local check, run against the base commit,
  compared 20 pictures with no changed pixels.
- `packages/cypher/src/components/ui/menu-entries.stories.tsx`: in One Model
  Three Surfaces, click Confidence, then press ArrowUp and Enter to return
  to Most recent. At 375 and 900 CSS pixels in Chromium and WebKit, each
  menu went from a 0 by 0 box to one round 6 by 6 dot, inset 5 pixels in the
  16 by 16 column. Only the selected row showed it. In the default theme,
  32 pixels per column met the change threshold, up from zero. The labels
  and row rectangles matched the base. Light and dark forced-color captures
  in Chromium matched the base byte for byte. These captures and the theme
  contrast below were taken on `main` with #99 plus the forced-colors change.
  No menu source has changed on `main` since.
- `apps/docs/.storybook/preview.ts`: in each toolbar theme, compare the
  rendered center pixel with the row background in the same column. Across
  all three menus at both widths in Chromium, the lowest contrast was 5.20:1
  at rest (teaching) and 4.55:1 highlighted (crt-rain).

## Accepted risks

- The continuous check uses one host for the shared renderer. The other two
  hosts, exact geometry and theme contrast were checked separately. Browser
  emulation does not cover every system high-contrast palette.

## Confidence

The old code passed the existing story checks and failed the new pixel check.
The fixed pointer and unchanged label positions isolate the selected mark.

## Reviewer Guidance

Keep Confidence highlighted while comparing both choices. The dot should
move independently of the highlight. The snapshot menu is a replica, so
use the live story to check the fix.
