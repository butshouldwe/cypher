---
slice: native-map-import
pr: 71
repository: butshouldwe/cypher
created: '2026-12-13'
kind: fix
control:
  base: 759cd4fdc4509f7ea2674e4efeda44e7c81e93ac
  head: 91262ffb46453e86eea34bd8fccd52e5189f204e
  run: '( set -o pipefail; cd -P "${DISPOSABLE_TREE:?}" && [[ $PWD == "${TMPDIR:?}/"* && ! -e .git ]] && { (cd packages/argus && node --run build) && cd packages/cypher && node --run build && node --test --test-reporter=tap scripts/native-import.test.mjs; } 2>&1 | awk ''/^(not )?ok [0-9]+ - native ESM renders |^# (tests|pass|fail) /{print} /TypeError .*ERR_IMPORT_ATTRIBUTE_MISSING/{print $1, $2}'' )'
  base_transcript: receipts/evidence/native-map-import/base.txt
  head_transcript: receipts/evidence/native-map-import/head.txt
files:
  - packages/cypher/package.json
  - packages/cypher/scripts/native-import.test.mjs
  - packages/cypher/src/components/stretch/cypher-map.tsx
  - receipts/2026-12-13--native-map-import.md
  - receipts/evidence/native-map-import/base.txt
  - receipts/evidence/native-map-import/head.txt
depends_on: []
supersedes: []
gate_config: []
risk_surface:
  tier: execution-only
probes:
  - name: native-map-import
    run: '( set -o pipefail; cd -P "${DISPOSABLE_TREE:?}" && [[ $PWD == "${TMPDIR:?}/"* && ! -e .git ]] && { (cd packages/argus && node --run build) && cd packages/cypher && node --run build && node --test --test-reporter=tap scripts/native-import.test.mjs; } 2>&1 | awk ''/^(not )?ok [0-9]+ - native ESM renders |^# (tests|pass|fail) /{print} /TypeError .*ERR_IMPORT_ATTRIBUTE_MISSING/{print $1, $2}'' )'
    transcript: receipts/evidence/native-map-import/head.txt
---

## Interpretation

GitHub issue `butshouldwe/cypher#63` concerns native Node ESM imports. A caller
importing only Button from the package root still loads the map module. Its
atlas import must work without a bundler, both there and through `/stretch`.

## Decision

The map declares `with { type: 'json' }` on `world-atlas/land-110m.json`
rather than changing the package exports or bundling the atlas. Cypher's
`publish:check` runs the native regression test before the package checks.
Each case imports one named export in a fresh Node process and checks the
opening tag of its server-rendered markup.

## Invariants

For the offline control, extract separate `git archive` snapshots of the
base and candidate under `TMPDIR`. The head identifies the tested source;
after merge, use the merged revision for a new candidate run. In each fresh
archive, copy `node_modules` at the root and in `packages/argus` and
`packages/cypher` from the installed candidate with `cp -RP`. Check that
links stay inside the copy. Copy `packages/cypher/scripts/native-import.test.mjs`
from that candidate if absent and compare both copies with `cmp`.

Set `DISPOSABLE_TREE` to each archive root in turn for the same Bash control.
It builds Argus and Cypher before testing. Never target a checkout. Run the
probe from the built candidate root and set `DISPOSABLE_BASE` to the built
base archive for red.

- Button renders a `button` from `/ui` and the root. CypherMap renders a
  `div` from the root and `/stretch`.
  probe: `cd packages/cypher && node --test scripts/native-import.test.mjs`
- On the base, only Button from `/ui` renders. Node rejects the atlas import
  in the other three cases.
  red: `( set -o pipefail; cd "${DISPOSABLE_BASE:?}/packages/cypher" && node --test --test-reporter=tap scripts/native-import.test.mjs 2>&1 | awk '/^(not )?ok |^# (pass|fail) /{print} /TypeError .*ERR_IMPORT_ATTRIBUTE_MISSING/{print $1, $2}' )`
  expect: "ERR_IMPORT_ATTRIBUTE_MISSING"

## Verification

- `receipts/evidence/native-map-import/base.txt`: 1 passed, 3 failed, exit 1.
  The root Button and both CypherMap imports failed with the missing JSON
  attribute error. Button from `/ui` passed.
- `receipts/evidence/native-map-import/head.txt`: 4 passed, 0 failed, exit 0.
  Both builds used the same installed dependencies and test on Node 26.12.1.
  The filter drops timing and stack traces; `pipefail` preserves failures.

## Accepted risks

- Cypher maintainers: `packages/cypher/scripts/native-import.test.mjs` checks
  native loading and the first rendered tag, not browser interaction, map
  geometry or bundle size. The full release and visual checks did not run
  as part of this focused comparison.

## Confidence

The passing `/ui` control shows that Node could render Button on the base.
The other imports failed at the atlas dependency and passed with the JSON
attribute. This evidence covers the built workspace, not a registry install.

## Reviewer Guidance

Check the emitted map import for the JSON attribute. Keep the root Button
case separate from the map cases: it catches a broken root import even for
callers that never request a map.
