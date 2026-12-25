---
slice: visual-check-still
branch: fix/visual-check-still
pr: 0
repository: butshouldwe/cypher
created: 2026-12-25
kind: fix
control:
  base: 61ae0b2ac5391f7649ec18986dd65454a8dd8c03
  head: 84a88a04aa4acf2437d993b84c552e8b0aad6709
  run: node apps/docs/visual/late-move.mjs
  base_transcript: receipts/evidence/visual-check-still/before.txt
  head_transcript: receipts/evidence/visual-check-still/after.txt
files:
  - apps/docs/visual/core.check.mjs
  - apps/docs/visual/core.mjs
  - apps/docs/visual/late-move.mjs
  - apps/docs/visual/resize-probe.mjs
  - apps/docs/visual/run.mjs
  - apps/docs/visual/vitest.config.mjs
  - docs/VISUAL-CHECK.md
  - receipts/2026-12-25--visual-check-still.md
  - receipts/evidence/visual-check-still/after.txt
  - receipts/evidence/visual-check-still/before.txt
depends_on:
  - receipts/2026-12-24--picture-check-settle.md
supersedes: []
gate_config:
  - apps/docs/visual/vitest.config.mjs
probes:
  - name: Transient padding change during the first screenshot
    run: node apps/docs/visual/late-move.mjs
    transcript: receipts/evidence/visual-check-still/after.txt
---

## Interpretation

In `butshouldwe/cypher`, #98 waits for the plots to fit before capture.
The screenshot itself can undo that work. Both revisions need a stable
picture, including content below the viewport. A real difference must still
fail on the first comparison. This changes the local check, not the UI.

## Decision

The old screenshot briefly shrank the window to 1×1. On a failing Charts
capture, padding fell from 28 to 20 px. The first box grew from 518 to 534 px
and returned to 518, then the plot drew at 534. The PNG differed by 31,089
pixels. A check of only the initial and final viewport would miss the resize.

Keep the viewport fixed. Paint outside the main frame and clip to the document.
Chromium honors only the last `--blink-settings` switch. The first version
of this fix replaced Playwright’s mouse settings, leaving both sides blind to
hover-only changes. Pass the mouse and clipping values in one switch. Before
rendering either side, require `(hover: hover) and (pointer: fine)` and check
a mark below the fold. Hide carets and stop animations before settling.
Observe from the successful settle frame through capture. Reject movement
in memory, before writing or comparing.

QR had a separate 68-pixel edge difference without a geometry change. Repainting
the decorative overlay after its first paint reproduced the difference. In the
preview only, defer its first paint until assets are ready. Remove the temporary
rule before settle. The logo remains visible and every pixel is compared.

## Invariants

- A transient padding change during capture costs one attempt, not a difference.
  probe: `node apps/docs/visual/late-move.mjs`
  red: `58836 !== 0` with the same probe added to the base.
  expect: `2 attempts, 0 diff pixels`.
- Never use a moving PNG. After two retakes, report the third movement as an
  error. Missing mouse input or below-viewport paint is an error, even if both
  sides would agree.
  probe: `node --test apps/docs/visual/core.check.mjs`

## Verification

- `node apps/docs/visual/late-move.mjs` changed padding 28 → 20 → 28 on all five plots.
  The base failed with 58,836 changed pixels; the candidate passed with zero.
  See [before](evidence/visual-check-still/before.txt) and [after](evidence/visual-check-still/after.txt).
  The failing trace omits the checkout root. The tested Git blobs are
  `da2160ddca77cfd8f17fa2aec8266a6e5848a9aa` for `apps/docs/visual/run.mjs`
  and `2152586ba00f36e6f75abc1cb20ad335f9da61f3` for `apps/docs/visual/late-move.mjs`.
- `node --test apps/docs/visual/core.check.mjs` passed 16 tests, including the
  missing-mark control without the Blink setting, movement once and on every
  shot, overlay visibility, and failed command output and termination details.
  `node apps/docs/visual/core.check.mjs --resize` passed 18 including both real Charts probes.
- `pnpm visual:check --base 61ae0b2ac5391f7649ec18986dd65454a8dd8c03 --all` passed in ten initial runs.
  Each compared 570 pairs, including all ten themes for both Charts and QR.
  The first drew 570 bases, the other nine reused them. All 6,270 PNG records
  had equal endpoints and no events. No retakes. Cold: 13.01 minutes; warm:
  7.01 to 10.66. These runs preceded the mouse correction and registration
  of the standalone test in the resize suite. With the combined switch and
  a new empty cache, the same command passed in 12.61 minutes. All 570 head
  PNGs matched both the 570 freshly rendered bases and the tenth run byte
  for byte. No movement or retakes on either side.
- `node --test apps/docs/visual/core.check.mjs` exercised both preflight checks.
  The refusal test first failed with “Missing expected rejection.” Adding the
  guard alone rejected the old launch; combining the settings passed all three
  preflight tests. In a local control, the core `navigation-toolbar--snapshot`
  received a 4 px red button outline on one side only inside `@media (hover: hover)`.
  Both primary and any-device hover and fine-pointer queries matched. The
  comparison caught 3,508 changed pixels without retaking either image.
- `python3 -B apps/docs/visual/probe.py pixels` caught 35,289 changed pixels on
  the core status story both cold and warm. The warm run drew no bases. The
  revert passed with empty scope. Both records were present for all 80 differing
  rows in the cold report.
- `python3 -B apps/docs/visual/probe.py expressive` found zero changes cold and
  warm and caught 3,935,632 changed pixels across ten themes after a one-pixel shift.
- `AGENTS.md` checks passed locally: `pnpm install --frozen-lockfile`,
  `LINT_BASE=61ae0b2ac5391f7649ec18986dd65454a8dd8c03 pnpm lint`, `pnpm format:check`,
  `pnpm typecheck`, `pnpm test` (13 tasks, nine cached), `pnpm -C packages/cypher size`
  and `pnpm publish:check`. Lint initially flagged the unregistered probe.
  Registering it in the resize suite fixed that without an exclusion.
- `git diff --cached --shortstat --diff-algorithm=myers 61ae0b2ac5391f7649ec18986dd65454a8dd8c03` including this receipt:
  `10 files changed, 693 insertions(+), 58 deletions(-)`.

## Accepted risks

- The mouse values mirror the installed Playwright version. Recheck them on
  upgrades. The preflight tests primary hover and fine pointer, not every
  input mode. The mark detects clipping, not every possible paint defect.
- The recorder cannot see all paint-only changes. With the new clip alone,
  10 of 300 QR navigations differed. Deferring first paint gave zero in 300,
  then zero in another 300 on the integrated change. The underlying browser
  cause is not established. A markup change may require revisiting the selector.
- The earlier Storybook discovery stop did not recur in these controls. Its cause is unknown.
  The report now preserves both streams, exit code and signal without retrying.

## Confidence

Recording alone matched all 570 saved PNGs from `8dcd8f4e`. The new capture
matched 460. All 110 others matched a separate viewport-only screenshot path
byte for byte. Each of those old captures crossed the breakpoint in the
recorder-only pass. Revision 6 redraws both sides; this is not a baseline approval.
At fourfold CPU slowdown, both Charts loops matched 300 of 300 PNGs. All 300
old shots recorded movement and none of the new ones did. The loop alone did
not reproduce the bad plot. These results cover the tested Chromium build.

## Reviewer Guidance

Check the single Blink switch and both preflight failures. Inspect the
discard branch before the writes in `apps/docs/visual/run.mjs` and
compare the forced-move traces. Inspect the last chart and the QR logo in the
full images. `docs/VISUAL-CHECK.md` describes the sidecars and report fields.
A stable difference must produce a diff without another screenshot.
