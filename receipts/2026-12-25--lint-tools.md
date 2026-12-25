---
slice: lint-tools
branch: chore/lint-tool-updates
pr: 0
repository: butshouldwe/cypher
created: '2026-12-25'
files:
  - README.md
  - apps/argus-base-demo/package.json
  - apps/argus-demo/package.json
  - apps/demo/package.json
  - apps/docs/package.json
  - evals/README.md
  - package.json
  - packages/argus/package.json
  - pnpm-lock.yaml
  - receipts/2026-12-25--lint-tools.md
  - receipts/evidence/lint-tools/census.txt
  - receipts/evidence/lint-tools/package.txt
  - receipts/evidence/lint-tools/peers.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: lint-tools-peers
    run: 'node -e ''const p=require("./package.json").devDependencies,q=require("./node_modules/@butshouldwe/oxlint-config/package.json").peerDependencies;const bad=Object.keys(q).filter(n=>p[n]&&p[n]!==q[n]);console.log(bad.length?"mismatch: "+bad.join(", "):"lint tools match the preset peers");process.exit(bad.length?1:0)'''
    transcript: receipts/evidence/lint-tools/peers.txt
---

## Interpretation

butshouldwe/cypher moves to the current shared lint preset and the exact tool
versions it asks for, then takes the other tool updates that need no source
change. No component, token, export or peer range changes, so there is no
changeset. "Before" below means `main` at
`8dcd8f4e4281fbc0e75975fc2fda2a0a76dca875`.

## Decision

| Tool | Before | After |
| --- | --- | --- |
| `@butshouldwe/oxlint-config` | 0.3.0 | 0.6.0 |
| `oxlint` | 1.94.0, and 1.82.0 in Argus | 1.98.0 |
| `oxlint-tsgolint` | 7.0.2007 | 7.1.2000 |
| `@effect/tsgo` | 0.70.0 | 0.79.0 |
| `oxfmt` | 0.71.0 | 0.84.0 |
| `vite` | 8.4.1 | 8.4.6 |
| `pnpm` | 12.6.0 | 12.30.1 |

The lint tools follow the preset's exact peers, not the newest releases.

TypeScript stays at 7.0.2. With 7.1.2 the Argus build stops in
`rolldown-plugin-dts` 0.27.14, whose peer range ends at TypeScript 7.0. The
current `tsdown`, 0.23.12, takes a version that accepts 7.1. Moving `tsdown`
from 0.22 needs its own change.

No rule is turned off and no finding is suppressed. `pnpm lint` reports no new
errors. It prints two warnings as new, in the area and bar chart stories. Both
are already on `main`, at the same lines. The comparison does not link the docs
app's packages into its copy of `main`, which would explain the difference.

## Invariants

- The installed lint tools are the versions the preset asks for.
  probe: `node -e 'const p=require("./package.json").devDependencies,q=require("./node_modules/@butshouldwe/oxlint-config/package.json").peerDependencies;const bad=Object.keys(q).filter(n=>p[n]&&p[n]!==q[n]);console.log(bad.length?"mismatch: "+bad.join(", "):"lint tools match the preset peers");process.exit(bad.length?1:0)'`
  red: `node -e 'const p={...require("./package.json").devDependencies,oxlint:"1.99.0"},q=require("./node_modules/@butshouldwe/oxlint-config/package.json").peerDependencies;const bad=Object.keys(q).filter(n=>p[n]&&p[n]!==q[n]);console.log(bad.length?"mismatch: "+bad.join(", "):"lint tools match the preset peers");process.exit(bad.length?1:0)'` expect: "mismatch: oxlint"

## Verification

- `receipts/evidence/lint-tools/census.txt`: the full lint count is 1,341 errors
  before and after, in the same places. Warnings go from 2,004 to 2,117. Of
  those, 1,916 come from rules for Effect, a library Cypher does not use.
- `receipts/evidence/lint-tools/package.txt`: all three packages keep the same
  file list, exports and size. The only changed line is Argus's own `oxlint`
  development version.
- `package.json` scripts `lint`, `format:check`, `typecheck`, `test` and
  `publish:check` pass, as does the size check. Types and tests ran uncached,
  3,353 tests in all.
- `apps/docs/package.json` script `test:stories` passes 673 stories in Chromium.
- `apps/docs/.storybook/main.ts`: the docs build before and after writes
  byte-identical `components.json`, `docs.json` and `index.json`, so the
  dropped `react-docgen` packages do not affect the props tables.
- `docs/VISUAL-CHECK.md`: the picture check runs on the final commit, after this
  file is written. The pull request gives its result.

## Accepted risks

- The older lint findings are not cleared here. Some of them sit in shipped
  components and need their own reviewed changes.
- 31 of the added warnings are React Compiler advice about existing
  components. They are listed in the census and not fixed.
- `pnpm` 12.30 notes that `fallow` and `ultracite` ask to install agent skills.
  Neither is approved, and the install succeeds without them.

## Confidence

High. The published files are the same apart from one development version, and
every check above ran on the final tool commits. Only this receipt and its
evidence follow them. Installs were run on Linux x64 only.

## Reviewer Guidance

Review the commits one at a time. The lockfile diff in the `pnpm` commit is the
largest: it removes duplicates and adds only `pnpm`'s own packages.
