---
slice: chromatic-threshold
branch: ci/chromatic-threshold
pr: 0
repository: butshouldwe/cypher
created: '2026-12-22'
files:
  - apps/docs/.storybook/preview.ts
  - docs/VISUAL-CHECK.md
  - receipts/2026-12-22--chromatic-threshold.md
  - receipts/evidence/chromatic-threshold/scope.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: scope
    run: 'git grep -nE "diffThreshold|diffIncludeAntiAliasing" -- apps packages'
    transcript: receipts/evidence/chromatic-threshold/scope.txt
---

## Interpretation

Chromatic missed the solid warning Badge change in butshouldwe/cypher#78.
Tune the docs Storybook comparison without changing the snapshots themselves.

## Decision

The default theme's rendered fill changed from `#e0b25c` to `#e3be78`, a
pixelmatch distance of 0.0526511. Of the candidates, 0.045 was the highest
at least one 0.005 step below that boundary. Going lower caught no more pairs.

## Invariants

- The docs preview sets the threshold once. No story or component overrides it,
  and anti-aliased pixels remain excluded.
  probe: `git grep -nE "diffThreshold|diffIncludeAntiAliasing" -- apps packages`

## Verification

- `pnpm visual:check --base HEAD --all` on `7db2e1e4` rendered all 57 stories
  twice in ten themes with an empty cache. All 570 pairs were byte-identical.
- `packages/cypher/src/stories/status-indicators.stories.tsx`: compared the
  ten saved Snapshot pairs from #78 using Playwright's pixelmatch with its
  default anti-alias exclusion. At 0.063, only two flagged, neither the
  default theme. At 0.050, eight flagged. At 0.045, all ten flagged,
  including 1,257 pixels in `cypher`.
- `pnpm -C apps/docs build`: in Chromium, Storybook's prepared Status
  Indicators Snapshot had `disableSnapshot: false` on both builds and went
  from no explicit threshold to `diffThreshold: 0.045` with this change.
  All 639 prepared stories inherited the same threshold. The 57 eligible IDs
  and the default theme were unchanged. The 375 and 1200 CSS pixel viewport
  screenshots of this story matched their respective base images exactly.

## Accepted risks

- Cypher maintainers: a lower threshold can expose rendering noise. Local
  renders cannot reproduce the noise on Chromatic's machines.

## Confidence

The real image pairs support the cutoff locally. Pixelmatch models the YIQ
comparison; it does not establish Chromatic's exact algorithm.

## Reviewer Guidance

Require zero changes in this pull request's Chromatic build. Investigate any
reported differences rather than accepting a new baseline for a settings change.
