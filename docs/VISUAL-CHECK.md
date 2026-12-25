# Local visual check

Run this before pushing a commit that can change Cypher’s Storybook output.
It is a local pre-push decision, not a CI job or a contributor Git hook.

```sh
pnpm install --frozen-lockfile
pnpm --dir apps/docs/visual --ignore-workspace install --frozen-lockfile
pnpm --dir apps/docs/visual --ignore-workspace exec playwright install chromium
pnpm visual:check --base <sha>
```

Use the PR base commit from the clean worktree that you intend to push.
The check requires Linux with Fontconfig (`fc-list`) and an installed
Playwright Chromium. It starts and stops its own loopback Storybook with
`--port 6106 --exact-port`. If the port is busy, stop and resolve the conflict.
It never falls through to another server. The contributor MCP at port 6006
is unchanged.

**Scope.** The check uses Storybook’s `stories changed` dependency graph
attached to the running instance. The graph follows component imports into
family captures; matching changed filenames alone would miss those captures.
Shared inputs, removals and incomplete graph results fall back to the full
set when the head graph cannot establish scope. Added and removed eligible
capture IDs are always checked, even if the head graph omits them.
Test, declaration, prose and visual-harness-only changes pass with empty
scope. The harness has its own lockfile so changes to its tools cannot change
Storybook's dependency graph. A workspace lockfile change still selects all
eligible captures. The check
resolves effective `chromatic.disable` and `chromatic.disableSnapshot` on both
revisions, rather than maintaining a second list. The initial inventory is
**57 eligible stories** at **1200 CSS px** across **10 toolbar themes**.
The report distinguishes the inventory count from the affected subset.
For a full capture audit, append `--all`. For example, run
`pnpm visual:check --base HEAD --all` to compare two renders of the same
commit instead of taking the empty-scope fast path.

**Settling.** After render/play, theme, fonts, image decoding and any story
delay, the check hides text carets and stops animations before measuring the
page. It defers the first paint of the decorative QR overlay until this point:
a repaint can change edge opacity without moving its box. The temporary
visibility rule is gone before settling. Each side has **5 seconds** to settle.
The check requires two animation frame intervals without changes to the body’s
nodes, attributes or text, with fonts loaded. Each nonempty visx `ParentSize`
box must also contain a plot whose SVG width and height match the box. A quiet
page can still have a pending resize: visx can defer the next draw for 300 ms.
Waiting for the actual dimensions avoids sleeping that long on every page.
Failure to settle reports an error at `settle`.

**Capture.** A normal full-page screenshot can briefly resize Chromium to
1×1. That switches the responsive padding and queues a chart redraw. Instead,
the check asks Chromium to paint outside the main frame and clips to the
settled document dimensions without resizing the viewport. Chromium uses only
its last `--blink-settings` switch, so the same switch also carries Playwright’s
headless mouse settings. Before drawing either revision, the check requires
`(hover: hover) and (pointer: fine)` and a colored mark below the viewport on
a tall test page. Either failure stops the run with an error. Otherwise both
sides could silently omit mouse-only styles or content below the fold.

From the frame that passes settle until the screenshot returns, a page is
moving if it reports a window or visual viewport resize, crosses the 40rem
breakpoint, mutates document nodes, text or attributes, or changes a sampled
measurement. Samples include viewport and page size, breakpoint, font status,
plot padding, box and SVG dimensions, and logo rectangles. The recorder checks
each animation frame and the final state; it keeps events even when the page
moves back. It cannot detect every paint-only change.

A moving picture is discarded in memory **before** saving or comparing it.
The check reloads the story and repeats the whole capture at most twice.
Movement on the third attempt ends the run with a `screenshot` error naming
the side, story, theme and movement. A pixel difference never triggers a
retake. The outer Vitest budget for an
explicit `--all` audit is 20 minutes for both sides together (15 minutes
for the normal check). This does not extend any individual capture stage.

To exercise the resize race after setup, run:

```sh
pnpm --filter @butshouldwe/argus --filter @butshouldwe/argus-base build
node apps/docs/visual/core.check.mjs --resize
```

The first probe briefly holds narrow padding through the first chart draw, then
restores the real padding. It stretches the forced page’s 300 ms timers to
1,200 ms to keep a slow screenshot inside the race window. It logs the five
widths in story order (bars, line, donut, scatter, heatmap) and compares
against an independent, settled capture of the same story. The second changes
padding during the first screenshot and restores it before the call returns.
It expects one discarded attempt and zero changed pixels. Run just the second
probe with `node apps/docs/visual/late-move.mjs`.

**Comparison.** The Vitest browser project drives the actual Storybook preview
in one Chromium. It waits for the story’s initial render/play and web fonts,
requests reduced motion and disables Chromium's partial tile rasterization so prior
paints do not change the pixels at translucent, rounded edges. The threshold
is **zero changed pixels**; a dimension change or
added/removed capture also blocks. The JSON report names the story, theme,
changed pixels and available base/head/diff PNGs. A render error, missing
report or incomplete run is not a pass. A capture timeout reports `status:
"error"` with its revision side, story, theme and stage. A completed comparison
that changed pixels instead reports `status: "diff"`.

Each PNG has a `.png.json` record with `start`, `events` and `end`, including
cached base images. Capture revision 6 redraws both sides instead of reusing
older pictures. In `report.json`, differing rows include `records.base` and
`records.head` (null on an absent side). `retakes` lists each new attempt
and the discarded record that caused it. The last rejected record is in
`error.record`. If Storybook’s `stories changed` process fails, look under
`error.command` for `code`, `signal`, `stdout` and `stderr`.

Capture pages use the Storybook accessibility addon's manual mode so the pixel
check can render historical stories with existing accessibility violations.
Render and play errors still fail the check. The accessibility addon retains
its normal automatic audit in Storybook outside the capture pages.

**Cache and review.** Reports and images live under
`${XDG_CACHE_HOME:-$HOME/.cache}/cypher-visual-check`, not in Git. Base renders
are keyed by the base commit, Chromium build, installed font files and capture
settings revision. Later checks render only missing base captures. The cache
can be discarded; it is not an approval record. Review intentional differences
with the maintainer. Chromatic remains the sole approved baseline.

Chromatic captures only the default `cypher` theme and uses a per-pixel YIQ
color distance threshold of `0.045` to catch subtle changes like the solid
warning Badge fill.

Both revisions build and render in disposable trees outside the checkout.
The Vitest and Storybook caches used for the run stay there too. An interrupt
or termination signal stops the owned preview process group, with a two-second
grace period before forced termination. No separate preview is stopped.
