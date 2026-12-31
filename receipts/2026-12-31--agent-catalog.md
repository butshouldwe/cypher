---
slice: agent-catalog
branch: docs/agent-catalog
pr: 0
repository: butshouldwe/cypher
created: '2026-12-31'
kind: docs
files:
  - apps/docs/.storybook/main.ts
  - apps/docs/src/component-docs.test.mjs
  - packages/cypher/src/components/ai/ai.stories.tsx
  - packages/cypher/src/components/ai/chat.stories.tsx
  - packages/cypher/src/components/charts/charts.stories.tsx
  - packages/cypher/src/components/control-typography.stories.tsx
  - packages/cypher/src/components/experimental/experimental.stories.tsx
  - packages/cypher/src/components/expressive/expressive.stories.tsx
  - packages/cypher/src/components/expressive/focus-glow.stories.tsx
  - packages/cypher/src/components/expressive/gradients.stories.tsx
  - packages/cypher/src/components/expressive/lamp-heading.stories.tsx
  - packages/cypher/src/components/expressive/live-promotions.stories.tsx
  - packages/cypher/src/components/expressive/prop-gallery.stories.tsx
  - packages/cypher/src/components/expressive/spring.stories.tsx
  - packages/cypher/src/components/expressive/tracing-beam.stories.tsx
  - packages/cypher/src/components/hexreign-blood-cathedral.stories.tsx
  - packages/cypher/src/components/hexreign-masque-of-knives.stories.tsx
  - packages/cypher/src/components/hexreign-tapestry-of-claims.stories.tsx
  - packages/cypher/src/components/hexreign-warchiefs-table.stories.tsx
  - packages/cypher/src/components/layout/density.stories.tsx
  - packages/cypher/src/components/layout/elevation.stories.tsx
  - packages/cypher/src/components/prototypes/audit-planetarium.stories.tsx
  - packages/cypher/src/components/prototypes/creation-engine-foundry.stories.tsx
  - packages/cypher/src/components/prototypes/field-systems-ops.stories.tsx
  - packages/cypher/src/components/prototypes/pearl-protocol-garden.stories.tsx
  - packages/cypher/src/components/prototypes/tension-press-monolith.stories.tsx
  - packages/cypher/src/components/stretch/media.stories.tsx
  - packages/cypher/src/components/stretch/stretch.stories.tsx
  - packages/cypher/src/components/teaching/teaching.stories.tsx
  - packages/cypher/src/components/theme-frontier.stories.tsx
  - packages/cypher/src/components/theme-proof.stories.tsx
  - packages/cypher/src/components/ui/app-shell.stories.tsx
  - packages/cypher/src/components/ui/form-lockup.stories.tsx
  - packages/cypher/src/components/ui/menu-entries.stories.tsx
  - packages/cypher/src/diagrams/diagrams.stories.tsx
  - packages/cypher/src/stories/ai.stories.tsx
  - packages/cypher/src/stories/anchored-surfaces.stories.tsx
  - packages/cypher/src/stories/brand.stories.tsx
  - packages/cypher/src/stories/charts.stories.tsx
  - packages/cypher/src/stories/choice-controls.stories.tsx
  - packages/cypher/src/stories/content-surfaces.stories.tsx
  - packages/cypher/src/stories/diagrams.stories.tsx
  - packages/cypher/src/stories/expressive-interactions.stories.tsx
  - packages/cypher/src/stories/feedback-messages.stories.tsx
  - packages/cypher/src/stories/layout-flow.stories.tsx
  - packages/cypher/src/stories/layout-framing.stories.tsx
  - packages/cypher/src/stories/media.stories.tsx
  - packages/cypher/src/stories/modal-surfaces.stories.tsx
  - packages/cypher/src/stories/navigation.stories.tsx
  - packages/cypher/src/stories/pickers.stories.tsx
  - packages/cypher/src/stories/status-indicators.stories.tsx
  - packages/cypher/src/stories/text-entry.stories.tsx
  - packages/cypher/src/stories/typography.stories.tsx
  - receipts/2026-12-31--agent-catalog.md
  - receipts/evidence/agent-catalog/component-docs.txt
  - receipts/evidence/agent-catalog/docs-list-after.txt
  - receipts/evidence/agent-catalog/docs-list-before.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: component-docs
    run: 'cd apps/docs && node_modules/.bin/vitest run --reporter=tap-flat src/component-docs.test.mjs'
    transcript: receipts/evidence/agent-catalog/component-docs.txt
---

## Interpretation

The Storybook catalog in butshouldwe/cypher should help an app builder pick
an export or a composition. A regression fixture, a private renderer or an
unpublished prototype should not look like an installable component.

## Decision

Use `!manifest` on whole pages and on individual test or exploration
stories in otherwise useful groups. Keep the existing test and snapshot
settings. Keep the booking components but hide the unrelated form demo:
its three snippets render a local BookingForm that consumers cannot import.

Give each remaining composition a purpose in its metadata. Set the Autodocs
component description to an empty string on those pages because otherwise
Storybook prints the raw summary and example tags above the first story.

Replace the 95 allowed missing entries with the pages that document those
exports. A shared page must show the named import in a snippet or example.
Add examples for the diagram parts and motion provider, restore DrawerClose
to imports and use the on-demand entry point for the lazy AppShell example.
The root AppShell page must still exist.

## Invariants

Run offline with workspace dependencies and the library build in place.

- Each listed entry has a one-line summary. Each public component has its
  own entry or a visible import on its designated family page.
  probe: `cd apps/docs && node_modules/.bin/vitest run --reporter=tap-flat src/component-docs.test.mjs`
  red: `cd apps/docs && node_modules/.bin/vitest run --reporter=tap-flat src/component-docs.test.mjs -t rejects`
  expect: "rejects a listed group without a summary"

## Verification

- `receipts/evidence/agent-catalog/docs-list-before.txt`: local MCP text at
  3990b8f7. The Components section had 174 entries, 49 without summary text.
  One more used the private menu renderer's description as a fallback.
- `receipts/evidence/agent-catalog/docs-list-after.txt`: 140 entries, all
  with summaries. The separate Docs section is not in either count.
- `apps/docs/src/component-docs.test.mjs`: the new check on the old stories
  reported 50 missing summary tags and nine missing public imports. The
  group control failed against the old check because it returned no errors.
  The negative tests now assert rejection, so passing them means the bad
  input was caught.
- `pnpm -C apps/docs test:stories`: 719 passed in 174 files before and after.
  All 74 tests in the 34 hidden files ran both times. The two runs reported
  the same six advisory axe findings. The story index kept every test ID.
- `pnpm -C apps/docs dev`: opened previews in Chromium. Density and Control
  Typography matched the original pixels at 375 and 1200 CSS pixels. Checked
  the Autodocs text for Density, Spring and Batch D after the change.
- `receipts/evidence/agent-catalog/component-docs.txt`: nine checks passed.
- `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check` and
  `pnpm typecheck` passed. `pnpm test` passed all ten tasks, including 90
  documentation tests and 4,119 library tests.
- `pnpm -C packages/cypher size` and `pnpm publish:check` passed. The
  visual comparison needs a clean commit. See the pull request for its
  result against the base commit.

## Accepted risks

- `apps/docs/src/component-docs.test.mjs` replaces the old expected gap list
  with an empty error list. The import check proves discovery, not that each
  shared export has a standalone props table or every snippet runs alone.
- Moving a shared example requires updating its page ID in the test. An
  unrelated import cannot silently take its place.

## Confidence

The saved lists and local documentation checks cover the generated catalog.
They do not measure how often a particular client selects the right component.

## Reviewer Guidance

Compare the two lists, then open the diagrams page and the drawer example.
Check that the hidden control typography fixture is still in Storybook.
