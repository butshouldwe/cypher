---
slice: command-palette-search
branch: fix/command-palette-search
pr: 0
repository: butshouldwe/cypher
created: '2026-12-22'
kind: fix
control:
  base: 347aa27af5976c312d933d021c12add7736736b3
  head: c43fb559e7d25a87de39df67fbb4b98bbf7b0c40
  run: '( set -o pipefail; git show c43fb559e7d25a87de39df67fbb4b98bbf7b0c40:packages/cypher/src/components/ui/command-palette.test.tsx > packages/cypher/src/components/ui/command-palette.test.tsx && NO_COLOR=1 pnpm -C packages/cypher exec vitest run command-palette.test.tsx --reporter=verbose --retry=0 2>&1 | awk ''/^ +(✓|×)|Test Files|  Tests /{print}'' )'
  base_transcript: receipts/evidence/command-palette-search/base.txt
  head_transcript: receipts/evidence/command-palette-search/head.txt
files:
  - .changeset/command-palette-search.md
  - apps/docs/src/AIWorkflow.mdx
  - apps/docs/story-failures.mjs
  - packages/cypher/src/components/ui/command-palette.test.tsx
  - packages/cypher/src/components/ui/command-palette.tsx
  - receipts/2026-12-22--command-palette-search.md
  - receipts/evidence/command-palette-search/base.txt
  - receipts/evidence/command-palette-search/head.txt
  - receipts/evidence/command-palette-search/stories.txt
depends_on: []
supersedes: []
gate_config: []
risk_surface:
  tier: execution-only
probes:
  - name: palette-stories
    run: '( set -o pipefail; CI=true pnpm -C apps/docs test:stories command-palette.stories.tsx 2>&1 | awk ''/^   +(✓|×)|Test Files|  Tests |stories; expected|^Expected failure/{print}'' )'
    transcript: receipts/evidence/command-palette-search/stories.txt
---

## Interpretation

Target repository: `butshouldwe/cypher`. Typing in the Command Palette should
leave only the matching commands, and Enter should run the match. Before this
change every command stayed visible, and Enter ran the first one.

## Decision

The palette drew its own unfiltered groups inside the Base UI list. It now draws
the groups that Base UI returns after filtering. A second filter in Cypher was
rejected, because two filters can disagree about which command is highlighted.

The message for no matches moves out of the listbox into a live status region.
Inside the listbox, the Base UI empty part consumed Escape, so the palette
stayed open. No public prop changes.

The known-failure list for the story tests is now empty.

## Invariants

Both probes run from the repository root after `pnpm install`, a build of
`packages/cypher` and a Chromium install.

- A search leaves only matching commands and the headings that still have one.
  Clearing it restores every command in order. A disabled command never runs.
  probe: `pnpm -C packages/cypher exec vitest run command-palette.test.tsx`
- In Chromium, the unchanged Keyboard Flow story passes with no known-failure
  entry.
  probe: `pnpm -C apps/docs test:stories command-palette.stories.tsx`

## Verification

- `receipts/evidence/command-palette-search/base.txt`: the new tests on the old
  component. 3 fail, 9 pass, exit 1.
- `receipts/evidence/command-palette-search/head.txt`: the same command on the
  fix. 12 pass, exit 0.
- `receipts/evidence/command-palette-search/stories.txt`: 5 stories pass, no
  expected failures, exit 0. On the old component Keyboard Flow fails.
- A Chromium script typed `theme` and pressed Enter at once. The old component
  ran New ledger entry. The fix ran Switch theme.

## Accepted risks

- Cypher maintainers: Escape pressed directly after an arrow key still leaves
  the palette open when there are results. That behavior is older than this
  change and needs its own fix.
- Cypher maintainers: two palette stories still report color contrast findings.
- Cypher maintainers: a check counts one removed assertion line in
  `packages/cypher/src/components/ui/command-palette.test.tsx`. It is a comment
  that contains the word "asserted". The comment said that only a real browser
  narrows the list, which was wrong. No assertion was removed.

## Confidence

The evidence covers Chromium and WebKit on Linux. It does not cover a screen
reader or a physical phone.

## Reviewer Guidance

Please check `packages/cypher/src/components/ui/command-palette.tsx`. The
function child of the list and the new `EmptyResults` part are the whole fix.
