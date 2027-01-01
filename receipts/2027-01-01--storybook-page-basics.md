---
slice: storybook-page-basics
branch: docs/storybook-page-basics
pr: 0
repository: butshouldwe/cypher
created: '2027-01-01'
kind: docs
files:
  - apps/docs/src/PageBasics.mdx
  - packages/cypher/src/components/ui/card.stories.tsx
  - packages/cypher/src/tokens/page-basics.test.ts
  - receipts/2027-01-01--storybook-page-basics.md
  - receipts/evidence/storybook-page-basics/tokens.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: tokens
    run: "set -o pipefail; cd packages/cypher && node_modules/.bin/vitest run src/tokens/page-basics.test.ts 2>&1 | awk '/Tests  |AssertionError:/'"
    transcript: receipts/evidence/storybook-page-basics/tokens.txt
---

## Interpretation

Readers of butshouldwe/cypher need a starting point for a page and a Card
example they can copy without looking up a story variable.

## Decision

Use the public layout and text components. Keep the Card example in the
shared story render so Storybook can print its children. Adding padding to
the root would double the inset around sections that already supply it.

## Invariants

- Page basics names tokens declared in the built theme stylesheet.
  probe: `set -o pipefail; cd packages/cypher && node_modules/.bin/vitest run src/tokens/page-basics.test.ts 2>&1 | awk '/Tests  |AssertionError:/'`
- Replacing the canvas token with `--cy-canvas` must fail the same check.
  red: `pnpm -C packages/cypher exec vitest run src/tokens/page-basics.test.ts`
  expect: "expected [ '--cy-canvas' ] to deeply equal []"

## Verification

- `pnpm exec turbo build --filter=@butshouldwe/cypher` built the CSS. The
  wrong canvas name failed the page assertion. The corrected guide and the
  mixed-name control both passed. See `receipts/evidence/storybook-page-basics/tokens.txt`.
- `pnpm -C apps/docs dev` exposed the local MCP tools. Before, docs-show
  could not find overview-page-basics--docs and printed `{entry}` for Raised.
  After, docs-list included the guide and docs-show returned the three token
  names and the complete Raised and Interactive examples on their pages.
- `pnpm test` passed 10 tasks, including 4,188 library tests and 92 docs
  tests. The import check reported 7 guides, 8 code blocks and 0 findings.
- `pnpm lint` reported no new errors and 10 warnings in the comparison.
  Format, typecheck, size and publish checks passed.

## Accepted risks

The test checks for a declaration in the built theme CSS, not its value or
coverage in every theme. Run the build before the focused test.

## Confidence

Chromium and WebKit showed the guide and the expanded example at 375 and
1200 pixels. The default Raised desktop screenshot matched the original.

## Reviewer Guidance

Open Overview / Page basics and Primitives / Card. Expand the first example
and check that the header, content and footer all appear inside the card.
