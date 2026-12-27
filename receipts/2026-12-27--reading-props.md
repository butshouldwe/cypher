---
slice: reading-props
branch: docs/reading-props
pr: 0
repository: butshouldwe/cypher
created: '2026-12-27'
kind: docs
files:
  - .changeset/reading-props.md
  - apps/docs/src/component-docs.test.mjs
  - packages/cypher/src/components/ui/prose.tsx
  - packages/cypher/src/components/ui/scroll-progress.tsx
  - receipts/2026-12-27--reading-props.md
  - receipts/evidence/reading-props/base.txt
  - receipts/evidence/reading-props/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: reading-props
    run: 'pnpm -C apps/docs exec vitest run src/component-docs.test.mjs'
    transcript: receipts/evidence/reading-props/head.txt
---

## Interpretation

The remaining gap in `butshouldwe/cypher` #46 is an empty interface body in
`docs.show` for Prose and ScrollProgress. Both already have summaries and
manifest entries. A count of inherited props tells readers nothing about
where a class applies or whether the component renders their children.

## Decision

Document the two optional fields on each interface, indexing the same native
`div` props that the components already inherit. This keeps the existing
React types, including explicit `undefined`, without changing the JSX.
Prose spreads children onto its reading column. ScrollProgress supplies its
own child after the spread, so it accepts children but ignores them.

## Invariants

- Both props blocks name and describe `className` and `children` with their
  types. The manifest check still compares the exact missing entry set.
  probe: `pnpm -C apps/docs exec vitest run src/component-docs.test.mjs`

## Verification

- `apps/docs/src/component-docs.test.mjs` passed all six tests originally at
  `f640202926d1ba5332fc38d3b9a24d5b2f7f2159`. Local `docs.show` for
  `content-prose` and `navigation-scroll-progress` showed 280 inherited props
  each and no named fields. Both now show 278 inherited props plus the two
  documented fields, `className?: string` and `children?: ReactNode`.
- `receipts/evidence/reading-props/base.txt` shows the strengthened test against
  those original components. It reported four undocumented fields.
  `receipts/evidence/reading-props/head.txt` shows all six tests passing after
  the interface edits. Both transcripts select test results only.
- `packages/cypher/src/components/ui/prose.tsx` and its ScrollProgress peer
  each produced identical JavaScript before and after under TypeScript's
  `transpileModule` with the React JSX transform. No CSS or story changed.

## Accepted risks

- Storybook now lists Themes and Css Only under Other Stories in the local
  Prose response instead of inlining both. `docs.showStory` returned the code
  for `content-prose--themes` and `content-prose--css-only` by story ID.
- The assertion follows Storybook's current interface and JSDoc format.
  A different Markdown renderer may need a corresponding test update.

## Confidence

The local tools exercise the same manifest and Markdown generator as the
regression test. This does not verify a hosted Storybook deployment.

## Reviewer Guidance

Compare the order of the prop spread and the nested bar in ScrollProgress
with the self-closing wrapper in Prose. Check the generated descriptions
against that distinction rather than the inherited count alone.
