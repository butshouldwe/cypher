---
slice: density-token-units
pr: 32
repository: butshouldwe/cypher
created: 2026-11-28
files:
  - packages/cypher/scripts/check-theme-tokens.mjs
  - packages/cypher/scripts/check-theme-tokens.test.mjs
  - packages/cypher/scripts/emit-tokens.mjs
  - packages/cypher/scripts/lib/theme-css-values.mjs
  - packages/cypher/scripts/lib/theme-token-map.mjs
  - packages/cypher/themes/schema.md
  - receipts/2026-11-28--density-token-units.md
  - receipts/evidence/density-token-units/controls.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: density-controls
    run: node --test --test-reporter=tap --test-name-pattern='^density-scaled ' packages/cypher/scripts/check-theme-tokens.test.mjs
    transcript: receipts/evidence/density-token-units/controls.txt
---

## Interpretation

Reject unitless numbers in density-scaled spacing before the emitter writes
CSS. Multiplying unitless zero by the density factor still produces a number,
not a length. Keep the responsive section spacing used by existing themes.

## Decision

The emitter and checker use the same path-to-form table. The checker accepts
non-negative `px`, `rem` or `em` dimensions on each path and also accepts the
specific three-argument `clamp()` form on `space.sectionBlock`. The emitter
only reads membership in the table; its output logic is unchanged.

## Invariants

- Every scaled path rejects bare numbers with a diagnostic naming that path
  and accepts `0px`. Only section block spacing accepts responsive `clamp()`,
  with a non-negative `vw` dimension between two non-negative lengths.
  probe: `node --test --test-name-pattern='^density-scaled ' packages/cypher/scripts/check-theme-tokens.test.mjs`
- All committed themes satisfy the rule.
  probe: `node packages/cypher/scripts/check-theme-tokens.mjs`

## Verification

- With checker sources from `7f9eae5169d9038dd6157ea6265a693fb4b84b9f`,
  the new focused tests had 35 failures and 13 passes. The former checker
  returned exit 0 for unitless `space.stack` referenced by a shadow.
- The focused suite passed all 48 controls at the fix. Adding a path with no
  rule to the shared table in a disposable copy failed that path's `0px`
  control. This checks that the tests pick up new paths without a second list.
- The checker accepted all 24 themes, and the full checker suite passed 242
  tests, including all 194 existing tests.
- `node packages/tokens/scripts/check-generated.mjs` matched all 24 legacy
  files. All emitters ran and the Quality output comparison found no changes
  across 48 generated paths. Authored token values, manifests, and the
  lockfile match the base.
- The offline frozen install, release and lint regression tests, `pnpm lint`
  (with `LINT_BASE` set to the base above), `pnpm format:check`,
  `pnpm typecheck --concurrency=1`, `VITEST_MAX_WORKERS=2 pnpm test --concurrency=1`,
  `pnpm -C packages/cypher size`, and `pnpm publish:check --concurrency=1`
  passed. No browser result or remote CI run is claimed; this change leaves
  the rendered assets unchanged.

## Accepted risks

The section block form is deliberately narrower than CSS math in general.
Nested functions, other units, and other argument counts require an explicit
contract change rather than passing through to the emitter.

## Confidence

The failure is visible at the checker CLI, including when a composite refers
to the invalid token. The existing corpus and emitter parity tests verify
that valid input still produces the same output.

## Reviewer Guidance

Check that the shared table is the only source of scaled paths and that the
checker enforces units at each position of the section block clamp.
