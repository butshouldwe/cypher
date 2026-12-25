---
slice: picture-check-settle
branch: fix/visual-check-settle
pr: 0
repository: butshouldwe/cypher
created: 2026-12-24
kind: fix
control:
  base: 2535629c9d6539ee5677b25391a7663f4c5f0d61
  head: 85e0082e753a760b6295a9a5e02faa9222516613
  run: node apps/docs/visual/core.check.mjs --resize
  base_transcript: receipts/evidence/picture-check-settle/before.txt
  head_transcript: receipts/evidence/picture-check-settle/after.txt
files:
  - apps/docs/visual/core.check.mjs
  - apps/docs/visual/core.mjs
  - apps/docs/visual/resize-probe.mjs
  - apps/docs/visual/run.mjs
  - apps/docs/visual/vitest.config.mjs
  - docs/VISUAL-CHECK.md
  - receipts/2026-12-24--picture-check-settle.md
  - receipts/evidence/picture-check-settle/after.txt
  - receipts/evidence/picture-check-settle/before.txt
depends_on:
  - receipts/2026-11-28--stable-local-visual-check.md
supersedes: []
gate_config:
  - apps/docs/visual/vitest.config.mjs
probes:
  - name: Delayed responsive redraw on unchanged Charts
    run: node apps/docs/visual/core.check.mjs --resize
    transcript: receipts/evidence/picture-check-settle/after.txt
---

## Interpretation

A completed Storybook play function does not guarantee a finished plot. The
local visual check must wait for the same condition on both sides and still
report any changed pixel. No component, theme, story or published API changes.

## Decision

The five Charts plots drew at 534, 534, 374, 534 and 566 CSS pixels. Restoring
28 px instead of 20 px of padding per side left 518, 518, 358, 518 and 550 px
inside the cards. The cards were right, but each drawing was still 16 px too
wide. The trailing visx redraw can wait 300 ms after the last resize. Even two
identical screenshots in that interval could both be wrong.

Check SVG dimensions against each nonempty ParentSize box, plus loaded fonts
and two animation frame intervals without body mutations. Wait at most five
seconds before reporting a `settle` error. Take one picture, never a retry on
difference. Revision 5 prevents reuse of earlier base PNGs. The outer timeout
for explicit `--all` runs increases from 15 to 20 minutes to accommodate 1,140
serial waits. The default run budget and zero-pixel threshold do not change.

## Invariants

- The same Charts story matches after a late resize.
  probe: `node apps/docs/visual/core.check.mjs --resize`
- A quiet, stale plot waits for its redraw. Continuous mutations fail with
  the side, story, theme and stage instead of producing a screenshot.
  probe: `node --test apps/docs/visual/core.check.mjs`
- A one-pixel move still fails with both fresh and reused base pictures.
  probe: `python3 -B apps/docs/visual/probe.py pixels`

## Verification

After [setup](../docs/VISUAL-CHECK.md), run
`pnpm --filter @butshouldwe/argus --filter @butshouldwe/argus-base build`.
For the control, use the test-only change with the original capture (only
exports added to the runner). The probe holds narrow padding through first
draw, restores the real layout and stretches 300 ms timers to 1,200 ms on
the forced page only. Times below are relative to each page's navigation;
`picture` records the state just after the screenshot returned.

- `node apps/docs/visual/core.check.mjs --resize`: four failures in four
  trials, 45,986 pixels each. [Before](evidence/picture-check-settle/before.txt):
  padding restored at 516 ms, picture at 678 ms, all widths right at 1,750 ms.
  [After](evidence/picture-check-settle/after.txt): restored at 567 ms, all
  widths right at 1,792 ms, picture at 1,923 ms, zero changed pixels. The
  checkout path is removed from the first transcript's stack trace.
- Without extending timers, one early trial matched the previously observed
  odd teaching PNG byte for byte; another caught the redraw. The forced
  failure also reproduced on source from before #91, #92 and #93. Those
  changes are not required. The original trigger for the early measurement
  is unknown; changing padding is a sufficient reproduction.
- `node --test apps/docs/visual/core.check.mjs`: 7 passed originally. The
  two new tests failed on old capture, then all 9 passed.
- `pnpm visual:check --base 2535629c9d6539ee5677b25391a7663f4c5f0d61 --all`:
  separate empty caches, Chromium 151.0.7922.34. All 570 pairs byte-identical
  each time. Before: 12.72 minutes. After: 13.52 and 12.38 minutes. Each run
  rendered 570 base images. No retakes.
- Twenty fresh Storybook starts per version with Chromium at 2× CPU slowdown,
  Charts and QR across ten themes: 0/400 odd before, 0/400 after. This proves
  nothing about the fix. The forced resize distinguishes the two versions.
- `python3 -B apps/docs/visual/probe.py pixels`: shift detected cold and warm,
  100 pairs each, 35,289 changed pixels on the core status indicators both times.
  An earlier run stopped in Storybook's `stories changed` discovery, before any
  pictures. The same command then passed on unchanged source. The cause of that
  error is unknown.
- `python3 -B apps/docs/visual/probe.py expressive`: zero differences cold and
  warm, then 3,935,632 changed pixels across all ten themes after the shift.
- `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check`,
  `pnpm typecheck`, `pnpm test`, `pnpm -C packages/cypher size` and
  `pnpm publish:check` exited 0 with normal task caching. No publication or
  visual approval was performed.

## Accepted risks

- The check recognizes the current visx 4 inline wrapper and assumes an
  unscaled drawing. A new wrapper can evade detection; a lookalike without
  a plot could time out. Rerun the real resize probe on library upgrades.
- The historical QR difference is **not established**. The 68 changed pixels
  were on the right and bottom edges of the logo (x 583–617, y 422–455).
  Its 33.59375 px box started at (583.203125, 421.765625). The canvas digest
  was identical in seven experiments. An extra 650 ms and a canvas layer each
  gave the usual image. Promoting the logo changed 70 pixels, not the same
  68. Making it 34 px changed 134 and still left a fractional y position.
  None reproduced the odd PNG. No logo or rasterization change is proposed.

## Confidence

The forced resize tests the actual dev preview, capture and pixel comparator.
It shows that the previous capture could precede the trailing draw and that
this particular race now waits. Quiet frames alone cannot rule out future
asynchronous work or compositor-only changes.

## Reviewer Guidance

Check the two traces in plot order: bars, line, donut, scatter, heatmap. The
forced trace must show all five widths stale at padding release even on the
passing run. Verify that the single screenshot occurs after alignment and
that no comparison result can send execution back to capture.
