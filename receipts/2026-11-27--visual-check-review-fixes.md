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
  - receipts/2026-11-27--visual-check-review-fixes.md
  - receipts/evidence/visual-check-review-fixes/isolation-red.txt
  - receipts/evidence/visual-check-review-fixes/isolation.txt
  - receipts/evidence/visual-check-review-fixes/logic.txt
  - receipts/evidence/visual-check-review-fixes/pixels.txt
  - receipts/evidence/visual-check-review-fixes/removed-red.txt
  - receipts/evidence/visual-check-review-fixes/sigint-red.txt
  - receipts/evidence/visual-check-review-fixes/sigint.txt
  - receipts/evidence/visual-check-review-fixes/sigterm.txt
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
---

## Interpretation

Cypher's local visual check must catch removed eligible captures even when
Storybook only names surviving IDs. The run must not overwrite a contributor's
builds or leave the preview running when interrupted. Component output,
Chromatic, workflows and hooks are unchanged.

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
- Each red transcript records `git rev-parse HEAD` before and after committing
  the disposable story fixture, so the source and executed revisions are explicit.

## Accepted risks

- Maintainer: the cold path starts the HEAD preview twice so it can defer
  captures without rendering every story. The warm path does not do so.
- Maintainer: a hard kill of the supervising process itself is not trappable.
  The bounded cleanup contract covers SIGINT and SIGTERM.

## Confidence

The controls exercise actual Storybook inventories and Chromium screenshots.
The local visual-check diff contains no preview inputs and should have empty
scope against the target base. Review or acceptance of Chromatic baselines is
outside this change.

## Reviewer Guidance

Check the cold and warm inventory paths separately. Verify that SIGINT/SIGTERM
stop only the owned process group and that the cache guard rejects a location
inside the contributor checkout. Use the ignored-path isolation comparison,
not plain Git status, to verify the config loader leaves the checkout alone.
