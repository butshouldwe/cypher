---
slice: runtime-imports
branch: fix/check-runtime-imports
pr: 0
repository: butshouldwe/cypher
created: '2026-12-28'
kind: fix
control:
  base: 50f9b1341a28dea0cd63e1090c9be8446d746887
  head: 009aa8050d65b8fedad67270855929697cdf91b7
  run: >-
    set -o pipefail; node --test scripts/*imports.test.mjs | awk '!NF{done=1} !done'
  base_transcript: receipts/evidence/runtime-imports/base.txt
  head_transcript: receipts/evidence/runtime-imports/head.txt
files:
  - .github/workflows/quality.yml
  - receipts/2026-12-28--runtime-imports.md
  - receipts/evidence/runtime-imports/base.txt
  - receipts/evidence/runtime-imports/head.txt
  - scripts/check-undeclared-imports.mjs
  - scripts/check-undeclared-imports.test.mjs
depends_on: []
supersedes: []
gate_config:
  - .github/workflows/quality.yml
risk_surface:
  tier: full
  full_paths:
    - .github/workflows/quality.yml
probes:
  - name: runtime-imports
    run: >-
      set -o pipefail; node --test scripts/*imports.test.mjs | awk '!NF{done=1} !done'
    transcript: receipts/evidence/runtime-imports/head.txt
---

## Interpretation

The Cypher 0.4.5 dry run in butshouldwe/cypher stopped at the Icon JSDoc
example. The check must distinguish documentation from runtime dependencies
without exempting self-imports or changing what ships.

## Decision

Use the existing Babel parser with project configuration disabled. Walk the
syntax tree for import declarations, re-exports, dynamic imports and direct
require calls. Read string literals and templates without substitutions.
Reject syntax errors with the file path. Stripping comments first could hide
real imports after a string containing a comment delimiter.

Quality runs the fixture tests and reuses the builds from `pnpm test` for the
same three-package loop as Publish. No package, version or release step changes.

## Invariants

- Examples stay inert. The CLI rejects real undeclared literals, a missing
  build and malformed JavaScript. It names the file for a parse failure.
  probe: `node --test scripts/check-undeclared-imports.test.mjs`
  red: `node --test scripts/*imports.test.mjs`
  expect: "ignores import in JSDoc example"

Run the red command at the base above with only the new test file added.
The two transcripts keep the test names, totals and exit codes. The output
filter omits stack traces and pipefail preserves the failing test status.

## Verification

- `node --test scripts/check-undeclared-imports.test.mjs`: 10 passed and 7 failed on the
  base with the test added. All 17 passed on the implementation. The base
  misread three comment forms and a quoted example, missed both literal
  dynamic imports and accepted invalid JavaScript.
- `pnpm build` succeeded at both revisions. Running the release check
  from each package failed only for Cypher on the base, naming
  dist/components/ui/icon.js. All three passed on the implementation.
- `node scripts/release-npm.mjs pack` produced matching SHA-256 values
  at both revisions with separate output directories, repository
  butshouldwe/cypher and the three package directories in release order.

```text
argus-base  2834eb2791a85ae2887daa917519debbb58e1d321e2801a287b420fe4d148754
argus       91ea0d1323b1eb16132f5f9f8c03da73b3cdd2290fc53601afae40688919e4bb
cypher      a2aa382fd892f5769205ce21cf8e94018d703d68bbfc533b4a32927940e2fe5a
```

## Accepted risks

- Maintainers: the check does not evaluate computed specifiers or resolve
  aliases. It treats direct calls named require as dependency references,
  even if local code shadows that name.

## Confidence

The fixtures exercise the CLI in temporary packages. The real build checks
cover the preserved Icon example. These local runs do not verify hosted CI
or registry staging.

## Reviewer Guidance

Compare the example and self-import fixtures: only the surrounding text
changes. Check that the Quality loop follows the build and matches Publish,
including the failure propagation from each package.
