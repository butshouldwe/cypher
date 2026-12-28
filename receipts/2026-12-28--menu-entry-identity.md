---
slice: menu-entry-identity
branch: fix/menu-entry-identity
pr: 0
repository: butshouldwe/cypher
created: '2026-12-28'
kind: fix
control:
  base: 7204a5bc7a0b3271190f5bbd8a9d4757ce6ec5c2
  head: ac1a69cb41294e9ccd69f93b8bd3b78e8c975225
  run: 'set -eo pipefail; pnpm install --offline --package-import-method=copy --frozen-lockfile >/dev/null 2>&1; f=packages/cypher/src/components/ui/menu-entries.test.tsx; if [ "$(git rev-parse HEAD)" = 7204a5bc7a0b3271190f5bbd8a9d4757ce6ec5c2 ]; then git show ac1a69cb41294e9ccd69f93b8bd3b78e8c975225:$f > $f; fi; cd packages/cypher; NO_COLOR=1 node_modules/.bin/vitest run menu-entries.test.tsx --reporter=verbose 2>&1 | awk "/AssertionError:| Tests  |[✓×] src.components.ui.menu-entries/"'
  base_transcript: receipts/evidence/menu-entry-identity/base.txt
  head_transcript: receipts/evidence/menu-entry-identity/head.txt
files:
  - .changeset/menu-entry-identity.md
  - packages/cypher/src/components/ui/menu-entries.stories.tsx
  - packages/cypher/src/components/ui/menu-entries.test.tsx
  - packages/cypher/src/components/ui/menu-entries.tsx
  - receipts/2026-12-28--menu-entry-identity.md
  - receipts/evidence/menu-entry-identity/base.txt
  - receipts/evidence/menu-entry-identity/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: menu-entries
    run: 'set -eo pipefail; pnpm install --offline --package-import-method=copy --frozen-lockfile >/dev/null 2>&1; f=packages/cypher/src/components/ui/menu-entries.test.tsx; if [ "$(git rev-parse HEAD)" = 7204a5bc7a0b3271190f5bbd8a9d4757ce6ec5c2 ]; then git show ac1a69cb41294e9ccd69f93b8bd3b78e8c975225:$f > $f; fi; cd packages/cypher; NO_COLOR=1 node_modules/.bin/vitest run menu-entries.test.tsx --reporter=verbose 2>&1 | awk "/AssertionError:| Tests  |[✓×] src.components.ui.menu-entries/"'
    transcript: receipts/evidence/menu-entry-identity/head.txt
---

## Interpretation

In butshouldwe/cypher, swapping two groups in an open menu gave the second
group the first group's choices and keyboard focus. The fix belongs in the
shared entry renderer, not in each caller or in the menu bar's top row.

## Decision

Match siblings by entry kind and stable id, or by text when no id is present.
Radio options follow their value. Count occurrences within each identity,
not across the list. Keep separators positional. Nothing forwards id to HTML.

Keys alone kept DOM focus but left the highlight on the old row. After the
collection reindexes, notify Base UI of focus only if the original item
still has focus and has lost the tab stop. This avoids blurring the row.

## Invariants

- Focus, the next arrow step, checkmarks, radio choices and open submenus
  follow the same entries. Duplicate labels and ids still render every row.
  probe: `set -eo pipefail; pnpm install --offline --package-import-method=copy --frozen-lockfile >/dev/null 2>&1; f=packages/cypher/src/components/ui/menu-entries.test.tsx; if [ "$(git rev-parse HEAD)" = 7204a5bc7a0b3271190f5bbd8a9d4757ce6ec5c2 ]; then git show ac1a69cb41294e9ccd69f93b8bd3b78e8c975225:$f > $f; fi; cd packages/cypher; NO_COLOR=1 node_modules/.bin/vitest run menu-entries.test.tsx --reporter=verbose 2>&1 | awk "/AssertionError:| Tests  |[✓×] src.components.ui.menu-entries/"`

## Verification

- `receipts/evidence/menu-entry-identity/base.txt`: the implementation's test file
  against the base renderer in a disposable copy gave 9 failures and 4 passes.
  All three menu hosts reported the wrong checked row after the group swap.
- `receipts/evidence/menu-entry-identity/head.txt`: the same 13 cases passed on the
  implementation commit. The control needs both commits and a warm pnpm store.
- `pnpm -C packages/cypher typecheck` passed. In Chromium, the open menu
  matched the original at 375 and 1280 CSS pixels with reduced motion.
  The open menu had no axe findings. Escape returned focus to the trigger.
- `packages/cypher/src/components/ui/menu-entries.stories.tsx`: captures
  before-375.png, fixed-375.png, before-1280.png and fixed-1280.png accompany
  the review outside Git. In a temporary three-action example, reversing
  A, B, C kept A highlighted and ArrowUp reached B. The full repository
  checks run on the receipt commit and are reported with the review.

## Accepted risks

- Callers need distinct ids for ambiguous siblings. Repeated identities
  match by occurrence, and changing an unkeyed text label resets its state.
  Moving an entry to another parent also starts a new identity.
- Maintainers should recheck arrow navigation after Base UI updates. The
  repair relies on its focus handler and tab index. A parent focus listener
  can observe an additional bubbling focusin after a move.

## Confidence

The controls exercise the public hosts, not a key generator. The keyboard
check distinguishes retaining a node from navigating from its new position.
The browser check covers Chromium, not every browser or assistive technology.

## Reviewer Guidance

Compare the checked rows and focused actions in the two transcripts. Try
renaming the wrap checkbox with and without its id. Check that navigating
after a move follows the visible order and that duplicates remain distinct.
