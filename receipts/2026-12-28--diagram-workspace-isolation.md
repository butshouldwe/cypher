---
slice: diagram-workspace-isolation
branch: fix/diagram-workspace-isolation
pr: 0
repository: butshouldwe/cypher
created: '2026-12-28'
kind: fix
control:
  base: 7204a5bc7a0b3271190f5bbd8a9d4757ce6ec5c2
  head: 179b876414603917d61d21ef34e3966f07ece69c
  run: "set -o pipefail; pnpm -C packages/cypher exec vitest run src/diagrams/use-node-overrides.test.tsx --reporter=verbose 2>&1 | awk '/ > |AssertionError:|^ +Tests  /'"
  base_transcript: receipts/evidence/diagram-workspace-isolation/base.txt
  head_transcript: receipts/evidence/diagram-workspace-isolation/head.txt
files:
  - .changeset/diagram-workspace-isolation.md
  - packages/cypher/src/diagrams/use-node-overrides.test.tsx
  - packages/cypher/src/diagrams/use-node-overrides.ts
  - receipts/2026-12-28--diagram-workspace-isolation.md
  - receipts/evidence/diagram-workspace-isolation/base.txt
  - receipts/evidence/diagram-workspace-isolation/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: diagram-workspace
    run: "set -o pipefail; pnpm -C packages/cypher exec vitest run src/diagrams/use-node-overrides.test.tsx --reporter=verbose 2>&1 | awk '/ > |AssertionError:|^ +Tests  /'"
    transcript: receipts/evidence/diagram-workspace-isolation/head.txt
---

## Interpretation

A diagram in `butshouldwe/cypher` can still receive input while React prepares
another workspace. A move or reset belongs to the diagram on screen, even if
React later abandons the switch.

## Decision

Keep the persistence key and its positions together in React state. When the
key changes, retry the render with the new positions before children paint.
An effect-only reset would let children render the previous positions first.

Publish the pair to the event handlers in a layout effect, not during render.
Move and reset also update the pair immediately so a keyboard event can move
and save before the next render. The storage format and public props stay the same.

## Invariants

- A suspended switch cannot redirect a save or reset. A drag survives abandoning
  the switch. Once the switch commits, reset clears the new workspace.
  probe: `set -o pipefail; pnpm -C packages/cypher exec vitest run src/diagrams/use-node-overrides.test.tsx --reporter=verbose 2>&1 | awk '/ > |AssertionError:|^ +Tests  /'`

## Verification

Both runs use the test file from `179b876414603917d61d21ef34e3966f07ece69c`,
including the typed assertion helper. The passing run uses that commit's hook.
To reproduce the failure, use a disposable checkout of the base
and copy in only `packages/cypher/src/diagrams/use-node-overrides.test.tsx` from this branch.

- `receipts/evidence/diagram-workspace-isolation/base.txt`: the original hook at
  `7204a5bc7a0b3271190f5bbd8a9d4757ce6ec5c2` with the new test file fails all four
  suspended cases. The original two tests and the storage fallback case pass.
- `receipts/evidence/diagram-workspace-isolation/head.txt`: the same command passes all seven tests.
  The Strict Mode fixture waits for the pending diagram's sibling to start
  loading. Flowchart's ArrowRight moves the visible node from (1, 2) to (9, 2)
  and leaves the other workspace's stored value intact.

## Accepted risks

- `packages/cypher/src/diagrams/use-node-overrides.test.tsx`: the import of
  `expect` now also imports `vi`. No assertion was dropped. `expectSavedA`
  compares the full stored layout with `toEqual` at all four original call
  sites: after moving, after resetting B, after abandoning the switch and
  after ArrowRight. The checks on B remain separate.
- This prevents new writes to the wrong workspace. It cannot identify or
  repair previously misplaced positions. Storage errors still leave moves
  in memory only.

## Confidence

The control reproduces the wrong save and reset on the previous hook. The
keyboard test exercises Flowchart, not just the hook. These cases do not
simulate simultaneous edits in different browser tabs.

## Reviewer Guidance

Check that a suspended render does not write to the handler ref. Compare
saving within one keyboard event with saving a drag after cancellation of a
workspace switch. Both must preserve the visible workspace's other positions.
