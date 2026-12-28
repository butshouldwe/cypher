---
slice: table-row-identity
branch: fix/table-row-identity
pr: 0
repository: butshouldwe/cypher
created: '2026-12-28'
kind: fix
control:
  base: 7204a5bc7a0b3271190f5bbd8a9d4757ce6ec5c2
  head: 0edcec78936c63bf86828b71c780b52fc61b2e29
  run: "pnpm -C packages/cypher exec vitest run src/components/ui/table.test.tsx -t 'keeps an edit and focus on the same occurrence through a sort cycle'"
  base_transcript: receipts/evidence/table-row-identity/base.txt
  head_transcript: receipts/evidence/table-row-identity/head.txt
files:
  - .changeset/table-row-identity.md
  - packages/cypher/src/components/ui/table.test.tsx
  - packages/cypher/src/components/ui/table.tsx
  - receipts/2026-12-28--table-row-identity.md
  - receipts/evidence/table-row-identity/base.txt
  - receipts/evidence/table-row-identity/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: table-row-identity
    run: "pnpm -C packages/cypher exec vitest run src/components/ui/table.test.tsx -t 'keeps an edit and focus on the same occurrence through a sort cycle'"
    transcript: receipts/evidence/table-row-identity/head.txt
---

## Interpretation

In `butshouldwe/cypher`, sorting a Table without `rowKey` could put a draft
under another record. The edit and any focus still in the cell should move
with that occurrence of the row, not stay at its old screen position.

## Decision

Pair each row with its index in the supplied `rows` before sorting. Sort the
pairs, not the caller's array. Looking up a row by object identity would give
the same key to two occurrences of one object. The comparator still reads the
original rows, and a supplied `rowKey` still takes precedence.

## Invariants

- Sorting up, down and off keeps the second B's edit and focus on the second B.
  Distinct rows C and D with the same rank keep their relative order.
  probe: `pnpm -C packages/cypher exec vitest run src/components/ui/table.test.tsx -t 'keeps an edit and focus on the same occurrence through a sort cycle'`

## Verification

- `receipts/evidence/table-row-identity/base.txt` records the new test on
  `7204a5bc7a0b3271190f5bbd8a9d4757ce6ec5c2` with only the test added.
  The second B displayed A instead of the draft after the first sort.
- `receipts/evidence/table-row-identity/head.txt` records the same test passing.
  Both transcripts retain selected output and the command's exit status.
- `pnpm -C packages/cypher exec vitest run src/components/ui/table.test.tsx`
  passed all 15 cases. The package typecheck passed as well.
- `packages/cypher/src/components/ui/table.tsx` was also exercised in Chromium
  with B then A. After ascending sort the edited input and focus belonged to A
  before this change and B after it. See the review captures at 375 and 1200 px
  in the review packet, for example `head-cypher-375.png`.

## Accepted risks

- A source position identifies an occurrence only while the caller keeps the
  input order. Callers that reorder, insert or remove rows need a stable key.
- The memoized list allocates a pair per row even in the unsorted state.
  No new state, public prop, dependency or markup is needed.

## Confidence

The regression activates the button without transferring focus first. It does
not require a pointer click to return focus from the header to an input.
Keyboard activation in Chromium kept focus on the header. The browser check
also retained the draft on a caller reorder with an explicit key.

## Reviewer Guidance

Compare the two B editors after each sort. The second one moves from second
to third to fourth and back to second. Check that the callback receives the
original row rather than the pair and that clearing sort restores input order.
