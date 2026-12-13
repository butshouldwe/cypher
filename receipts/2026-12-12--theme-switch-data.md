---
slice: theme-switch-data
pr: 0
repository: butshouldwe/cypher
created: '2026-12-12'
kind: fix
control:
  base: dc070a569d5151a4119001d12f6961a25d24e770
  head: 3330a8d73543f7c89b7af062dc813fb229e5bd96
  run: '( cp -RP "$INSTALLED_TREE/node_modules" . && cp -RP "$INSTALLED_TREE/packages/cypher/node_modules" packages/cypher/ && git show 3330a8d73543f7c89b7af062dc813fb229e5bd96:packages/cypher/scripts/check-theme-tokens.test.mjs > packages/cypher/scripts/check-theme-tokens.test.mjs ) && ( set -o pipefail; cd packages/cypher && node --test --test-name-pattern=''runtime bundle excludes'' scripts/check-theme-tokens.test.mjs 2>&1 | awk ''/bundled tokens.gen.ts|runtime bundle excludes|pass [0-9]|fail [0-9]/{print}'' )'
  base_transcript: receipts/evidence/theme-switch-data/base.txt
  head_transcript: receipts/evidence/theme-switch-data/head.txt
files:
  - .github/workflows/quality.yml
  - packages/cypher/scripts/check-theme-tokens.test.mjs
  - packages/cypher/scripts/emit-tokens.mjs
  - packages/cypher/src/components/ui/theme-switcher.test.tsx
  - packages/cypher/src/components/ui/theme-switcher.tsx
  - packages/cypher/src/theme/switch.test.ts
  - packages/cypher/src/theme/switch.ts
  - packages/cypher/src/tokens/switch-data.gen.ts
  - packages/cypher/src/tokens/tokens.gen.ts
  - receipts/2026-12-12--theme-switch-data.md
  - receipts/evidence/theme-switch-data/base.txt
  - receipts/evidence/theme-switch-data/head.txt
depends_on: []
supersedes: []
gate_config:
  - .github/workflows/quality.yml
risk_surface:
  tier: full
  full_paths:
    - .github/workflows/quality.yml
probes:
  - name: theme-switch-data
    run: '( cp -RP "$INSTALLED_TREE/node_modules" . && cp -RP "$INSTALLED_TREE/packages/cypher/node_modules" packages/cypher/ && git show 3330a8d73543f7c89b7af062dc813fb229e5bd96:packages/cypher/scripts/check-theme-tokens.test.mjs > packages/cypher/scripts/check-theme-tokens.test.mjs ) && ( set -o pipefail; cd packages/cypher && node --test --test-name-pattern=''runtime bundle excludes'' scripts/check-theme-tokens.test.mjs 2>&1 | awk ''/bundled tokens.gen.ts|runtime bundle excludes|pass [0-9]|fail [0-9]/{print}'' )'
    transcript: receipts/evidence/theme-switch-data/head.txt
---

## Interpretation

ThemeSwitcher needs stable theme IDs and switchTheme needs font declarations.
Neither should pull the full token registry into its browser bundle.

## Decision

Generate the IDs and fonts together instead of filtering the registry at runtime.
Both entry points import this data directly and use the registry only for types.
The registry re-exports both values for existing callers. The quality workflow
adds the new module to its generated output comparison.

## Invariants

Run the probe offline from the installed candidate root. For red, point
`DISPOSABLE_BASE` at a disposable copy of the recorded base with the candidate
`check-theme-tokens.test.mjs` overlaid. Never run the control setup in a real
checkout. The operator supplies `INSTALLED_TREE` as an absolute path to an
installed checkout. Both control copies used `cp -RP` for root and package
dependencies.

- Each browser build includes its entry and `switch-data.gen.ts` but excludes
  `tokens.gen.ts` from its chunk module IDs.
  probe: `set -o pipefail; cd packages/cypher && node --test --test-name-pattern='runtime bundle excludes' scripts/check-theme-tokens.test.mjs 2>&1 | awk '/bundled tokens.gen.ts|runtime bundle excludes|pass [0-9]|fail [0-9]/{print}'`
- Both base builds include the registry.
  red: `( cd "${DISPOSABLE_BASE:?}/packages/cypher" && set -o pipefail && node --test --test-name-pattern='runtime bundle excludes' scripts/check-theme-tokens.test.mjs 2>&1 | awk '/bundled tokens.gen.ts|runtime bundle excludes|pass [0-9]|fail [0-9]/{print}' )`
  expect: "ThemeSwitcher bundled tokens.gen.ts"

## Verification

- `receipts/evidence/theme-switch-data/base.txt`: 0 passed, 2 failed, exit 1.
  ThemeSwitcher and switchTheme each bundled tokens.gen.ts.
- `receipts/evidence/theme-switch-data/head.txt`: 2 passed, 0 failed, exit 0.
  The standalone Node probe also passed both bundle tests.

## Accepted risks

Coverage limits for Cypher maintainers to review:

- `packages/cypher/scripts/check-theme-tokens.test.mjs` checks both bundles
  and lists the generated output. The filter ran only the bundle checks.
- `packages/cypher/src/components/ui/theme-switcher.test.tsx` checks stable
  picker order and selection. The focused run did not exercise this test.
- `packages/cypher/src/theme/switch.test.ts` checks font request order and
  deferred theme application. The focused run did not exercise these cases.

## Confidence

The failures identify the registry in both base bundles. The passing checks
establish module membership for those entry points, not a byte saving.

## Reviewer Guidance

Check that stable IDs retain registry order and that filtering experimental
IDs out of the picker does not remove their font declarations.
