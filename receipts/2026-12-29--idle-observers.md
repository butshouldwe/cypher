---
slice: idle-observers
branch: fix/idle-observers
pr: 0
repository: butshouldwe/cypher
created: '2026-12-29'
kind: fix
control:
  base: 74e3d0c39ec3838636718cf11d7b4f387fde1253
  head: 0bf9371c0bb0e87c132d24a61cab252dfc2f3692
  run: "set -o pipefail; pnpm -C packages/cypher test prose.test interactive-grid.test --maxWorkers=2 --reporter=verbose 2>&1 | awk '/ > |AssertionError:|^ +Tests  /'"
  base_transcript: receipts/evidence/idle-observers/base.txt
  head_transcript: receipts/evidence/idle-observers/head.txt
files:
  - .changeset/idle-observers.md
  - packages/cypher/src/components/expressive/interactive-grid.test.tsx
  - packages/cypher/src/components/expressive/interactive-grid.tsx
  - packages/cypher/src/components/ui/prose.test.tsx
  - packages/cypher/src/components/ui/prose.tsx
  - receipts/2026-12-29--idle-observers.md
  - receipts/evidence/idle-observers/base.txt
  - receipts/evidence/idle-observers/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: idle-observers
    run: "set -o pipefail; pnpm -C packages/cypher test prose.test interactive-grid.test --maxWorkers=2 --reporter=verbose 2>&1 | awk '/ > |AssertionError:|^ +Tests  /'"
    transcript: receipts/evidence/idle-observers/head.txt
---

## Interpretation

An unchanged Prose column measured on every render. InteractiveGrid repainted on
every frame even with the pointer outside the canvas.

## Decision

Observe actual content changes and resizes, not React renders. Exclude tabindex from
the mutation filter to avoid observing our own writes. Paint the grid on resize,
coalesce pointer changes and clear on leave or cancel. Reduced motion uses direct
draws.

## Invariants

Overflow makes a code block or table a keyboard stop. A change that removes overflow
also removes the stop. A stationary pointer and an idle grid do not request repeated
frames.

- probe: `pnpm -C packages/cypher test prose.test interactive-grid.test`

## Verification

Ten unchanged Prose renders rebuilt the resize observer ten times before and zero
after. At a fixed width, a short, long and short text sequence gave no tabindex, zero
and no tabindex in both runs. For 30 animation frames, Chromium counted 30 idle grid
clears before and zero after, both on mount and after pointer exit.

- `receipts/evidence/idle-observers/base.txt` records the failing tests on the base
  with only the new test files overlaid.
- `receipts/evidence/idle-observers/head.txt` records the same tests after the fix.

## Accepted risks

`packages/cypher/src/components/ui/prose.test.tsx` adds `vi` to the import
containing `expect`. No assertion was removed. The new test checks observer
reuse and both keyboard focus transitions.

Content mutations arrive on the next mutation delivery. The observer watches text,
child lists and common geometry attributes. It does not poll external stylesheets.

## Confidence

The browser probe counted real canvas clears and observed keyboard attributes. The
tests also change text outside React and verify that two pointer moves share one
frame.

## Reviewer Guidance

Try updating a code block without changing column width. Move across the grid and
leave, then resize the page with reduced motion enabled. The resting grid should
remain visible.
