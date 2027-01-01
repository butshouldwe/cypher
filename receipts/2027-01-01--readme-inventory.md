---
slice: readme-inventory
branch: docs/readme-inventory
pr: 0
repository: butshouldwe/cypher
created: '2027-01-01'
kind: docs
files:
  - AGENTS.md
  - packages/cypher/src/tokens/a11y-gates.test.ts
  - receipts/2027-01-01--readme-inventory.md
  - receipts/evidence/readme-inventory/correct.txt
  - receipts/evidence/readme-inventory/docs-only.txt
  - receipts/evidence/readme-inventory/stale.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: correct
    run: "set -o pipefail; cd packages/cypher && node_modules/.bin/vitest run src/tokens/a11y-gates.test.ts -t 'canonical docs state the component inventory exported by the public barrel' 2>&1 | awk '/Tests  |AssertionError:|Expected:|Received:/'"
    transcript: receipts/evidence/readme-inventory/correct.txt
---

## Interpretation

Contributors to butshouldwe/cypher should update the public component inventory
in the root README alone when the barrel changes.

## Decision

Point the contributor instructions to the README. The old test followed the
`CLAUDE.md` symlink to `AGENTS.md`, so changing the instructions alone failed.
Keep the count and family assertions and the separate skill file existence check.

## Invariants

- The README inventory must match the public barrel.
  probe: `set -o pipefail; cd packages/cypher && node_modules/.bin/vitest run src/tokens/a11y-gates.test.ts -t 'canonical docs state the component inventory exported by the public barrel' 2>&1 | awk '/Tests  |AssertionError:|Expected:|Received:/'`
  red: `pnpm -C packages/cypher exec vitest run src/tokens/a11y-gates.test.ts -t 'canonical docs state the component inventory exported by the public barrel'` (lower the README count by one first)
  expect: "README.md has a stale components/ui count"

## Verification

- `receipts/evidence/readme-inventory/docs-only.txt`: removing the duplicate
  with the old test still in place failed on the symlink.
- `receipts/evidence/readme-inventory/stale.txt`: lowering only the README
  count by one failed the count assertion. Restoring the original bytes passed
  (`receipts/evidence/readme-inventory/correct.txt`).
- `pnpm test` passed all 10 tasks, including 4,171 Cypher tests. Frozen install,
  lint, format, typecheck, size and publish checks passed as well.

## Accepted risks

`packages/cypher/src/tokens/a11y-gates.test.ts` no longer checks optional context
files. They are not inventory sources. The README still has to match both the
module count and the sorted families.

## Confidence

The focused test rejected the stale README and passed with the original text.
No runtime code, generated data or package exports changed.

## Reviewer Guidance

Lower the count in the root README by one and rerun the probe. Check that the
failure names the README, then undo the temporary edit and run it again.
