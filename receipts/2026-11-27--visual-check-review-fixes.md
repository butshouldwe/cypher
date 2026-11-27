---
slice: visual-check-review-fixes
pr: 0
repository: butshouldwe/cypher
created: 2026-11-27
files:
  - apps/docs/visual/cli.mjs
  - apps/docs/visual/core.check.mjs
  - apps/docs/visual/core.mjs
  - apps/docs/visual/probe.py
  - apps/docs/visual/run.mjs
  - apps/docs/visual/vitest.config.mjs
  - docs/VISUAL-CHECK.md
  - packages/cypher/src/components/experimental/review-scorecard.tsx
  - receipts/2026-11-27--visual-check-review-fixes.md
  - receipts/evidence/visual-check-review-fixes/isolation-red.txt
  - receipts/evidence/visual-check-review-fixes/isolation.txt
  - receipts/evidence/visual-check-review-fixes/logic.txt
  - receipts/evidence/visual-check-review-fixes/pixels.txt
  - receipts/evidence/visual-check-review-fixes/removed-red.txt
  - receipts/evidence/visual-check-review-fixes/sigint-red.txt
  - receipts/evidence/visual-check-review-fixes/sigint.txt
  - receipts/evidence/visual-check-review-fixes/sigterm.txt
  - receipts/evidence/visual-check-review-fixes/stay-card-head.txt
  - receipts/evidence/visual-check-review-fixes/stay-card-main.txt
  - receipts/evidence/visual-check-review-fixes/stay-card-red.txt
  - receipts/evidence/visual-check-review-fixes/vite-loader-red.txt
depends_on: [receipts/2026-11-26--local-visual-check.md]
supersedes: []
gate_config: []
probes:
  - name: scope and cache identity
    run: node --test apps/docs/visual/core.check.mjs
    transcript: receipts/evidence/visual-check-review-fixes/logic.txt
  - name: removed capture and checkout isolation
    run: python3 apps/docs/visual/probe.py isolation
    transcript: receipts/evidence/visual-check-review-fixes/isolation.txt
  - name: no-op, pixel canary and revert
    run: python3 apps/docs/visual/probe.py pixels
    transcript: receipts/evidence/visual-check-review-fixes/pixels.txt
  - name: SIGINT
    run: python3 apps/docs/visual/probe.py SIGINT
    transcript: receipts/evidence/visual-check-review-fixes/sigint.txt
  - name: SIGTERM
    run: python3 apps/docs/visual/probe.py SIGTERM
    transcript: receipts/evidence/visual-check-review-fixes/sigterm.txt
  - name: Stay Card same-revision pixel control
    run: python3 apps/docs/visual/probe.py stay
    transcript: receipts/evidence/visual-check-review-fixes/stay-card-head.txt
  - name: Stay Card pixel comparison with historical base
    run: python3 apps/docs/visual/probe.py stay --against c1f1a8613a0a0af7188a8726ed905b9ccdcd9cc1
    transcript: receipts/evidence/visual-check-review-fixes/stay-card-main.txt
---

## Interpretation

Cypher's local visual check must catch removed eligible captures even when
Storybook only names surviving IDs. The run must not overwrite a contributor's
builds or leave the preview running when interrupted. Historical axe findings
must not prevent a pixel comparison from rendering the base. Fix the actual
Stay Card score contrast defect as well. Chromatic, workflows and hooks are
unchanged.

## Decision

Use the graph to prune only captures present on both sides. Always include the
symmetric difference of the two eligible inventories. When the base inventory
is cold, discover both inventories before capturing HEAD. Use a fresh page for
each preview so a Vite reload from one revision cannot interrupt the next.

Build and render in disposable trees. HEAD is a local clone at the exact
commit so the dependency graph can still resolve `--since` against the base.
Ship the Vitest/Vite cache to the same disposable area, and retain only the
reports and reusable baseline outside the checkout. Load the harness's ESM
config natively: Vite's bundled loader writes a temporary module under the
checkout's `node_modules` before `cacheDir` takes effect.

Let the CLI parent own the runner's process group, including Storybook. On
SIGINT or SIGTERM the parent sends SIGTERM and escalates to SIGKILL after two
seconds if the group is still present. Vitest's signal handler is no longer
responsible for the preview's cleanup.

Storybook marks `storyFinished` as an error when the automatic axe audit
reports a violation, even when the story rendered. Use the addon's manual mode
only on capture pages, keep real render and play errors blocking, and invalidate
the previous screenshot cache revision. Separately, keep the semantic score
tint but use the theme's ink token for the score numeral. In the teaching theme
the prior green numeral on its tinted background measured 4.26:1, below 4.5:1.

## Invariants

- Added and removed eligible captures are selected even when the head graph
  lists only retained IDs. Changing either the Chromium build or the font hash
  changes the baseline cache key.
  probe: `node --test apps/docs/visual/core.check.mjs`

## Verification

Transcripts are under `receipts/evidence/visual-check-review-fixes/`.

- `removed-red.txt`: on `c1f1a86`, unexporting `SnapshotSelection` while
  retaining `Snapshot` incorrectly passed after 10 comparisons. `isolation.txt`
  records the corrected exit 1, `diff` status and ten removal rows for
  `visual-regression-choice-controls--snapshot-selection`.
- `isolation-red.txt`: with the scope fix alone, 132 existing Argus build-output
  mtimes changed. On `cd2b38c`, `vite-loader-red.txt` shows zero Argus output
  changes but two changed ignored paths, including `node_modules/.vite-temp`;
  the ignored Git status alone did not reflect the write. `isolation.txt`
  compares `git status --ignored --porcelain -z` and recursively snapshots
  ignored file and directory mtimes (including both docs dependency trees)
  alongside the existing Argus build output check. After 20 comparisons,
  ignored status was unchanged and none of the 25,796 ignored paths or 132
  build output mtimes changed.
- `sigint-red.txt`: before the shutdown fix, the runner or preview was still
  active after the five-second bound. `sigint.txt` and `sigterm.txt` show
  normal exits with codes 130 and 143 and a free port within five seconds.
- `pixels.txt`: a no-op and exact revert passed with empty scope. Shifting Badge
  by one CSS pixel failed and named the Status Indicators family in both cold
  and warm runs (100 comparisons each; 100 cold base renders, zero warm).
  The Core diff contained 35,289 changed pixels, visually confined to the
  Badge specimens. Base/head/diff PNGs were retained outside Git.
- `logic.txt`: seven focused tests passed, including independent Chromium and
  font-hash cache-key changes.
- `stay-card-red.txt`: the unpatched runner fails in the teaching-theme base
  capture before comparing any pixels. The Storybook completion reporter
  identified axe `color-contrast` on the 8.9 overall score.
- `stay-card-main.txt`: both sides rendered the Stay Card in ten themes in a
  30-row non-empty comparison against `c1f1a86`. The visual command returned
  `diff`, not `error`. The 198 changed teaching pixels are confined to the
  overall score numeral. `stay-card-head.txt` compares the corrected revision
  to a render-equivalent fixture: all 30 comparisons pass without pixel changes.
- The ordinary Storybook preview still ran axe automatically. In Teaching the
  corrected Stay Card had no violations at 1200 or 390 CSS pixels, and Tab
  moved from Compare to View stay at both widths. The score numeral no longer
  triggered the Daydream contrast rule either.
- Each red transcript records `git rev-parse HEAD` before and after committing
  the disposable story fixture, so the source and executed revisions are explicit.

## Accepted risks

- Maintainer: the cold path starts the HEAD preview twice so it can defer
  captures without rendering every story. The warm path does not do so.
- Maintainer: a hard kill of the supervising process itself is not trappable.
  The bounded cleanup contract covers SIGINT and SIGTERM.
- Maintainer: the separate Daydream retail badge remains at 4.33:1 on both
  revisions. That pre-existing finding is outside the score-ink correction.

## Confidence

The controls exercise actual Storybook inventories and Chromium screenshots.
The score contrast correction is an intentional pixel difference against the
target base. It is not a render failure or acceptance of a new Chromatic
baseline; maintainers still review the changed images.

## Reviewer Guidance

Check the cold and warm inventory paths separately. Verify that SIGINT/SIGTERM
stop only the owned process group and that the cache guard rejects a location
inside the contributor checkout. Use the ignored-path isolation comparison,
not plain Git status, to verify the config loader leaves the checkout alone.
