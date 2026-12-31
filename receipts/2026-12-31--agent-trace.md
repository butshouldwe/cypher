---
slice: agent-trace
branch: feat/agent-trace
pr: 0
repository: butshouldwe/cypher
created: '2026-12-31'
kind: feature
files:
  - .changeset/agent-trace.md
  - apps/docs/src/component-docs.test.mjs
  - packages/cypher/src/components/ai/agent-trace.stories.tsx
  - packages/cypher/src/components/ai/agent-trace.test.tsx
  - packages/cypher/src/components/ai/agent-trace.tsx
  - packages/cypher/src/components/ai/agent-trace.variants.ts
  - packages/cypher/src/entries/ai.ts
  - packages/cypher/src/index.ts
  - packages/cypher/surface-facts.json
  - receipts/2026-12-31--agent-trace.md
  - receipts/evidence/agent-trace/deep.png
  - receipts/evidence/agent-trace/development.txt
  - receipts/evidence/agent-trace/handoff.png
  - receipts/evidence/agent-trace/head.txt
  - receipts/evidence/agent-trace/states.png
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: agent-trace
    run: "set -o pipefail; pnpm -C packages/cypher test agent-trace.test.tsx 2>&1 | awk '/Tests  /'"
    transcript: receipts/evidence/agent-trace/head.txt
---

## Interpretation

A reader should be able to follow a handoff and find a failed call without
opening every branch. This adds AgentTrace to butshouldwe/cypher without
changing how an existing flat trace renders.

## Decision

TraceViewer frames a flat ToolCallTimeline. Adding a second input shape and
expansion state there would complicate a simple list. AgentTrace uses nested
ordered lists and a native disclosure button only where there is more to read.
It reuses the timeline dot styles, pairs marks with words and checks for errors
inside closed branches. Indentation stops growing after five levels.

IDs identify steps across the entire run. Open IDs live above the nested lists
so hiding a branch does not erase the selection inside it. Callers can instead
pass openIds and handle onOpenChange. No migration or new dependency is needed.

## Invariants

- Closing a branch shows a hidden error and reopening restores its expanded
  child. Controlled clicks request changes. Appending a step and updating a
  sibling keeps the focused disclosure, open detail and test scroll offset.
  probe: `set -o pipefail; pnpm -C packages/cypher test agent-trace.test.tsx 2>&1 | awk '/Tests  /'`
  red: `pnpm -C packages/cypher test src/components/ai/agent-trace.test.tsx`
  expect: "Failed to resolve import"

The red run used the new test on base 3990b8f7d19799ac6f9f8c038e20047357a3e83d
before the component existed. The intermediate local-only implementation also
failed both the controlled click and default expansion cases.

## Verification

- `receipts/evidence/agent-trace/development.txt` records the failing excerpts.
  `receipts/evidence/agent-trace/head.txt` records three passing tests.
- `pnpm install --frozen-lockfile`, `pnpm lint` and `pnpm typecheck` passed.
  Lint reported zero new errors and ten warnings, including the explicit list
  role retained for markerless lists in Safari.
- `pnpm test` passed all ten tasks, including 4,136 package tests. The portable
  story suites needed explicit render callbacks even though the browser could
  render directly from the component annotation.
- `pnpm -C packages/cypher size` passed after building the workspace packages.
  The AI entry went from 18.32 to 19.01 kB against a 21 kB limit. The first
  baseline attempt lacked the Argus build. `pnpm publish:check` passed.
- `pnpm -C apps/docs test:stories agent-trace.stories.tsx` passed seven stories
  with zero violations in seven axe audits.
- `receipts/evidence/agent-trace/handoff.png` shows the desktop disclosure.
  `receipts/evidence/agent-trace/states.png` and `receipts/evidence/agent-trace/deep.png`
  show the phone examples, including focus, a long name and a closed failure.

In Chromium and WebKit all seven stories fit 375 CSS pixels. Tab, Enter, Space,
tap and click exposed and hid the failure. The open handoff was inspected across
all ten toolbar themes at 375 and 1280 pixels. Light and dark browser preference
captures matched byte for byte within each theme. Reduced motion stopped the
running mark. The interaction stories are separate from the static snapshots.

In headless Chromium 151 at 1280 by 800, seven production React mounts of 500
visible tool rows with closed details took a median 29.6 ms. Timing started
after data generation and root creation, immediately before synchronous render,
and ended after reading scroll height to force layout. A one-row control ran
first. Opening the middle row, changing its status and appending row 501 kept
focus, expansion and the 13,077 pixel offset. The update median was 2.7 ms.

## Accepted risks

Callers must use stable, unique IDs. Closed detail content unmounts, so callers
should keep any editable data outside it. The timing covers layout, not paint,
and is a local observation rather than a performance gate.

## Confidence

The browser and unit checks exercise both ownership modes. The browser run
also checked real scrolling, which the simulated DOM cannot measure.

## Reviewer Guidance

In Handoff, close Gather observations and look for Failed inside. Reopen it
with Space. In Controlled Run, advance with the lookup open and check that
its result appears in place above the new steps.
