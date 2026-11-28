---
slice: stable-local-visual-check
pr: 0
repository: butshouldwe/cypher
created: 2026-11-28
files:
  - apps/docs/visual/cli.mjs
  - apps/docs/visual/core.mjs
  - apps/docs/visual/probe.py
  - apps/docs/visual/run.mjs
  - apps/docs/visual/vitest.config.mjs
  - docs/VISUAL-CHECK.md
  - receipts/2026-11-28--stable-local-visual-check.md
  - receipts/evidence/stable-local-visual-check/baseline-reproduction.txt
  - receipts/evidence/stable-local-visual-check/expressive-fixed.txt
  - receipts/evidence/stable-local-visual-check/expressive-red.txt
  - receipts/evidence/stable-local-visual-check/full-self-check.txt
  - receipts/evidence/stable-local-visual-check/raster-ablation.txt
depends_on: [receipts/2026-11-27--visual-check-review-fixes.md]
supersedes: []
gate_config: []
probes:
  - name: Expressive Interactions repeat capture and one-pixel shift
    run: python3 -B apps/docs/visual/probe.py expressive
    transcript: receipts/evidence/stable-local-visual-check/expressive-fixed.txt
---

## Interpretation

The local pixel check must distinguish a real visual change from differences
between renders of unchanged source. The default dependency-scoped comparison
must still short-circuit a nonvisual diff. A full self-comparison must render
both sides instead of treating the empty diff as a pass.

## Decision

Use Chromium's `--disable-partial-raster` in the local Vitest browser project,
and move the base cache revision from 3 to 4. Fresh base renders failed too,
so a missing cache-key input alone cannot explain the defect. Repeated captures
of one running Storybook produced multiple PNG digests for the same theme;
the changing pixels were on rounded, backdrop-filtered Compare label edges.
Disabling partial rasterization alone made all four captures byte-identical
within every theme. Disabling GPU, using fresh pages, and synchronizing
compositor stages alone did not. No story, component style or threshold changed.

Provide explicit `--all` scope for a self-audit. Without it, the ordinary
changed-story selection and empty-scope fast path are unchanged.

## Invariants

- A comment-only Expressive Interactions edit compares with zero diff pixels
  cold and warm. A one-CSS-pixel shift of the same story still fails with a
  nonzero count in each theme.
  probe: `python3 -B apps/docs/visual/probe.py expressive`
- Added and removed captures still participate in the comparison, and the base,
  Chromium build and installed-font hash still change the baseline cache key.
  probe: `node --test apps/docs/visual/core.check.mjs`

## Verification

The comparison base was `1e4e3cc2bd4bbf400412f19d4b865f20d0d99071` from GitHub.
A comment-only descendant selected just Expressive Interactions. Two copies
of the existing baseline failed with 355 and 293 changed pixels. Two runs
with the ten story PNGs cleared and regenerated failed with 303 and 297
changed pixels. Each run compared ten themes at threshold zero. Full per-theme
counts and SHA-256 diff hashes are in
[`baseline-reproduction.txt`](evidence/stable-local-visual-check/baseline-reproduction.txt).
The same-server four-capture ablation is in
[`raster-ablation.txt`](evidence/stable-local-visual-check/raster-ablation.txt).
The retained `hermes-head-crop.png` and `hermes-diff-crop.png` in the local
handoff show the corresponding label and its sparse edge differences.

The new probe's comment-only control failed on the historical commit
([red transcript](evidence/stable-local-visual-check/expressive-red.txt)).
The same probe at the fix passed cold and warm (ten comparisons each). A
one-CSS-pixel horizontal shift then failed at threshold zero in all ten
themes (3,935,632 changed pixels in total); see the
[fixed transcript](evidence/stable-local-visual-check/expressive-fixed.txt).

The fixed Vitest harness rendered the exact historical main SHA on both sides
three times. One run rendered 570 fresh baseline PNGs; the next two reused
that revision-4 baseline and rendered the head independently. Each run
compared 57 stories × 10 themes, exited 0 and reported zero changed pixels.
The verifier checked all 570 distinct base/head files per run for matching
SHA-256 digests in addition to checking the pixel report. See
[`full-self-check.txt`](evidence/stable-local-visual-check/full-self-check.txt).
The capture inputs in the implementation diff are unchanged; only the local
harness, its probe and documentation changed.

## Accepted risks

The flag changes the capture browser's raster policy, not the contributor
preview or Chromatic. The first run under the new policy must regenerate its
baseline. The measured stability applies to the pinned Chromium build and
local test environment; other browser builds still require a fresh baseline.

## Confidence

The cold-cache reproduction and same-server ablation distinguish a renderer
issue from stale baseline PNGs. The check still compares every RGBA pixel and
fails on a real displacement.

## Reviewer Guidance

Run the scoped probe above, or use `pnpm visual:check --base HEAD --all` in a
clean checkout for the full inventory. No Chromatic run or acceptance is
needed for this capture-only change.
