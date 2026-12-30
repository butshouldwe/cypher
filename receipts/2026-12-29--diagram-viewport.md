---
slice: diagram-viewport
branch: fix/diagram-viewport
pr: 0
repository: butshouldwe/cypher
created: '2026-12-29'
kind: fix
control:
  base: 74e3d0c39ec3838636718cf11d7b4f387fde1253
  head: c18367086af417ee7a7df5f1d579e9c389f67ff8
  run: "set -o pipefail; pnpm -C packages/cypher test diagram-canvas.test flowchart.test --maxWorkers=2 --reporter=verbose 2>&1 | awk '/ > |AssertionError:|^ +Tests  /'"
  base_transcript: receipts/evidence/diagram-viewport/base.txt
  head_transcript: receipts/evidence/diagram-viewport/head.txt
files:
  - .changeset/diagram-viewport.md
  - packages/cypher/src/diagrams/diagram-canvas.test.tsx
  - packages/cypher/src/diagrams/diagram-canvas.tsx
  - packages/cypher/src/diagrams/diagram-edge.tsx
  - packages/cypher/src/diagrams/diagram-node.tsx
  - packages/cypher/src/diagrams/diagram-parts.tsx
  - packages/cypher/src/diagrams/diagrams.stories.tsx
  - packages/cypher/src/diagrams/flowchart.test.tsx
  - packages/cypher/src/diagrams/flowchart.tsx
  - receipts/2026-12-29--diagram-viewport.md
  - receipts/evidence/diagram-viewport/base.txt
  - receipts/evidence/diagram-viewport/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: diagram-viewport
    run: "set -o pipefail; pnpm -C packages/cypher test diagram-canvas.test flowchart.test --maxWorkers=2 --reporter=verbose 2>&1 | awk '/ > |AssertionError:|^ +Tests  /'"
    transcript: receipts/evidence/diagram-viewport/head.txt
---

## Interpretation

Flowchart replaced supplied coordinates with a layered drawing. Moving the viewport
also made nodes and edges read their drawing options again even though only the
enclosing SVG transform changed.

## Decision

Keep the layered result for each missing axis and restore finite coordinates after
padding. Positioned models use boundary-to-boundary edges because a target need not
be below its source. Drag overrides still apply last. The SVG parts read zoom at drag
time. The public hook and minimap still subscribe to viewport changes.

## Invariants

The two automatic positions stay at SVG translations (24,28) and (24,158). A supplied
x of zero moves only the first translation to (-74,28). An imported rectangle at
(-60,40) keeps that corner.

- probe: `pnpm -C packages/cypher test diagram-canvas.test flowchart.test`

## Verification

For one node and one edge, two arrow presses and two zoom keys caused eight
render-time treatment reads before and zero after. The readout changed on every key.
The imported example now fits a phone and shows a horizontal chain instead of a
column.

- `receipts/evidence/diagram-viewport/base.txt` records the failing tests on the base
  with only the new test files overlaid.
- `receipts/evidence/diagram-viewport/head.txt` records the same tests after the fix.

## Accepted risks

Supplied positions can overlap each other or an automatic node. The layout does not
move pinned nodes to avoid collisions. Omit both axes to request automatic layout
throughout.

## Confidence

The control exercises the real canvas, nodes, edges and the public viewport hook. It
counts one dim lookup per part render, not elapsed time or React commits.

## Reviewer Guidance

Check the arrowheads on the imported example and zoom before dragging a node. Confirm
that the minimap still tracks the viewport and resetting returns to supplied
positions.
