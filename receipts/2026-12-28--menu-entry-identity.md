---
slice: menu-entry-identity
branch: fix/menu-entry-identity
pr: 0
repository: butshouldwe/cypher
created: '2026-12-28'
kind: fix
control:
  base: 7204a5bc7a0b3271190f5bbd8a9d4757ce6ec5c2
  head: a29b36b1171c6ce979525b4d26a9cc6617a22249
  run: 'set -eo pipefail; pnpm install --offline --package-import-method=copy --frozen-lockfile >/dev/null 2>&1; f=packages/cypher/src/components/ui/menu-entries.test.tsx; if [ "$(git rev-parse HEAD)" = 7204a5bc7a0b3271190f5bbd8a9d4757ce6ec5c2 ]; then git show a29b36b1171c6ce979525b4d26a9cc6617a22249:$f > $f; fi; cd packages/cypher; NO_COLOR=1 node_modules/.bin/vitest run menu-entries.test.tsx --reporter=verbose 2>&1 | awk "/AssertionError:| Tests  |[✓×] src.components.ui.menu-entries/"'
  base_transcript: receipts/evidence/menu-entry-identity/base-id.txt
  head_transcript: receipts/evidence/menu-entry-identity/head-id.txt
files:
  - .changeset/menu-entry-identity.md
  - packages/cypher/src/components/ui/menu-entries.stories.tsx
  - packages/cypher/src/components/ui/menu-entries.test.tsx
  - packages/cypher/src/components/ui/menu-entries.tsx
  - receipts/2026-12-28--menu-entry-identity.md
  - receipts/evidence/menu-entry-identity/base-id.txt
  - receipts/evidence/menu-entry-identity/head-id.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: menu-entries
    run: 'set -eo pipefail; pnpm install --offline --package-import-method=copy --frozen-lockfile >/dev/null 2>&1; f=packages/cypher/src/components/ui/menu-entries.test.tsx; if [ "$(git rev-parse HEAD)" = 7204a5bc7a0b3271190f5bbd8a9d4757ce6ec5c2 ]; then git show a29b36b1171c6ce979525b4d26a9cc6617a22249:$f > $f; fi; cd packages/cypher; NO_COLOR=1 node_modules/.bin/vitest run menu-entries.test.tsx --reporter=verbose 2>&1 | awk "/AssertionError:| Tests  |[✓×] src.components.ui.menu-entries/"'
    transcript: receipts/evidence/menu-entry-identity/head-id.txt
---

## Interpretation

In butshouldwe/cypher, swapping two groups in an open menu gave the second
group the first group's choices and keyboard focus. The fix belongs in the
shared entry renderer, not in each caller or in the menu bar's top row.

## Decision

Use a stable id to carry state and focus through sibling moves. Without one,
keep the existing position key. Matching text looked convenient but made a
live count change from Inbox (3) to Inbox (4) drop focus. It also cleared an
uncontrolled check when Show gutters became Hide gutters. A label describes
an entry and can change without replacing it.

Count occurrences per kind and id, and per value within a radio group.
These keys contain a colon, so even an id of "0" cannot collide with a
position. Keep separators positional and never pass the id to HTML.

Keys alone kept DOM focus but left the highlight on the old row. After the
collection reindexes, notify Base UI of focus only if the original item
still has focus and has lost the tab stop. This avoids blurring the row.

## Invariants

- Focus, the next arrow step, choices and open submenus follow entries with
  stable ids. Renaming in place without an id retains focus and checks.
  Radio options follow values. Duplicate ids, labels and values still render.
  probe: `set -eo pipefail; pnpm install --offline --package-import-method=copy --frozen-lockfile >/dev/null 2>&1; f=packages/cypher/src/components/ui/menu-entries.test.tsx; if [ "$(git rev-parse HEAD)" = 7204a5bc7a0b3271190f5bbd8a9d4757ce6ec5c2 ]; then git show a29b36b1171c6ce979525b4d26a9cc6617a22249:$f > $f; fi; cd packages/cypher; NO_COLOR=1 node_modules/.bin/vitest run menu-entries.test.tsx --reporter=verbose 2>&1 | awk "/AssertionError:| Tests  |[✓×] src.components.ui.menu-entries/"`

## Verification

- `receipts/evidence/menu-entry-identity/base-id.txt`: the implementation's test file
  against the base renderer in a disposable copy gave 9 failures and 6 passes.
  All three menu hosts reported the wrong checked row after the group swap.
- `receipts/evidence/menu-entry-identity/head-id.txt`: the same 15 cases passed on the
  implementation commit. The control needs both commits and a warm pnpm store.
- `packages/cypher/src/components/ui/menu-entries.test.tsx`: both no-id rename
  cases passed on base and failed with text keys before this revision. In a
  separate replay without ids, the menu and submenu still followed position
  as on base: B inherited the check, Y and focus. Adding ids to the group
  labels and submenu triggers kept those with A. Remounting the menu reset
  focus and restored the original choices in both runs.
- `pnpm -C packages/cypher typecheck` passed. In Chromium, the open menu
  matched the original at 375 and 1280 CSS pixels with reduced motion.
  The open menu had no axe findings. Escape returned focus to the trigger.
- `packages/cypher/src/components/ui/menu-entries.stories.tsx`: captures
  before-375.png, fixed-375.png, before-1280.png and fixed-1280.png accompany
  the review outside Git. In a temporary keyed example, reversing
  A, B, C kept A highlighted and ArrowUp reached B. The full repository
  checks run on the receipt commit and are reported with the review.

## Accepted risks

- Callers must give moving siblings distinct ids. Without ids a reorder can
  transfer state to a different entry. Duplicate ids of the same kind and
  duplicate option values match by occurrence. Moving to a different parent
  starts a new identity.
- `packages/cypher/src/components/ui/menu-entries.test.tsx` replaces the
  proposed text-reset case with two in-place rename regressions. The moved
  checkbox still checks both states and verifies that id stays out of HTML.
- Maintainers should recheck arrow navigation after Base UI updates. The
  repair relies on its focus handler and tab index. A parent focus listener
  can observe an additional bubbling focusin after a move.

## Confidence

The controls exercise the public hosts, not a key generator. The keyboard
check distinguishes retaining a node from navigating from its new position.
The browser check covers Chromium, not every browser or assistive technology.

## Reviewer Guidance

Compare the checked rows and focused actions in the two transcripts. Try
renaming a checkbox without an id, then moving it with an id. Check that
navigation after a move follows the visible order.
