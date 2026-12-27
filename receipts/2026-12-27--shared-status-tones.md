---
slice: shared-status-tones
branch: feat/shared-status-tones
pr: 0
repository: butshouldwe/cypher
created: '2026-12-27'
kind: feature
files:
  - .changeset/shared-status-tones.md
  - apps/demo/src/status-tones.test.tsx
  - apps/docs/src/component-docs.test.mjs
  - packages/cypher/scripts/lib/theme-token-map.mjs
  - packages/cypher/src/components/ui/alert.stories.tsx
  - packages/cypher/src/components/ui/alert.test.tsx
  - packages/cypher/src/components/ui/alert.tsx
  - packages/cypher/src/components/ui/alert.variants.ts
  - packages/cypher/src/components/ui/badge-contrast.test.ts
  - packages/cypher/src/components/ui/badge.variants.ts
  - packages/cypher/src/components/ui/text.stories.tsx
  - packages/cypher/src/components/ui/text.test.tsx
  - packages/cypher/src/components/ui/text.tsx
  - packages/cypher/src/components/ui/text.variants.ts
  - packages/cypher/src/entries/ui.ts
  - packages/cypher/src/index.ts
  - packages/cypher/src/tokens/tailwind-theme.gen.css
  - packages/cypher/src/tokens/tokens-contract.test.ts
  - receipts/2026-12-27--shared-status-tones.md
  - receipts/evidence/shared-status-tones/before.txt
  - receipts/evidence/shared-status-tones/consumer.txt
  - receipts/evidence/shared-status-tones/docs.txt
  - receipts/evidence/shared-status-tones/status.txt
  - receipts/evidence/shared-status-tones/stories.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: status
    run: 'pnpm -C packages/cypher exec vitest run src/components/ui/alert.test src/components/ui/badge-contrast src/components/ui/toast.test src/components/ui/text.test src/tokens/tokens-contract --reporter=verbose'
    transcript: receipts/evidence/shared-status-tones/status.txt
  - name: consumer
    run: 'pnpm -C apps/demo typecheck'
    transcript: receipts/evidence/shared-status-tones/consumer.txt
  - name: stories
    run: 'pnpm -C apps/docs test:stories ui/alert.stories ui/text.stories'
    transcript: receipts/evidence/shared-status-tones/stories.txt
  - name: docs
    run: 'pnpm -C apps/docs exec vitest run src/component-docs.test.mjs'
    transcript: receipts/evidence/shared-status-tones/docs.txt
---

## Interpretation

Issue #52 in `butshouldwe/cypher` asks for one application status map.
The scope clarification excludes editorial Callout tones. Toast uses a
separate priority API and keeps its four severity names.

## Decision

Derive `StatusTone` from the Badge recipe so category indices cannot leak
into it. Export the type at the root and from `/ui`. On Text, `neutral`
forces full ink, even for annotations; `default` leaves each role alone.
Like soft Badge labels, affirmative and warning copy use 75% and 60% hue
respectively, with the rest ink. The raw Tailwind utility is not this mix.

Alert keeps `info` as its default. The deprecated names `info`, `success`
and `error` share recipe classes with `accent`, `affirm` and `flag`.
Normalize the name for the announcement and glyph. Neutral pairs a square
and dash with “Update” and a polite status region. Warning and flag interrupt.

## Invariants

- The built package accepts one status map and lets consumers extend all
  three interfaces. Series labels still exclude status tones.
  probe: `pnpm typecheck`
- Each original Alert alias renders like its replacement. Both new Text
  colors pass AA on canvas and paper. The app can override `text-warning`.
  probe: `pnpm -C packages/cypher exec vitest run src/components/ui/alert.test src/components/ui/badge-contrast src/components/ui/toast.test src/components/ui/text.test src/tokens/tokens-contract --reporter=verbose`
- Storybook lists the public API and renders the examples.
  probe: `pnpm -C apps/docs exec vitest run src/component-docs.test.mjs`
  probe: `pnpm -C apps/docs test:stories ui/alert.stories ui/text.stories`

## Verification

- `receipts/evidence/shared-status-tones/before.txt` gives selected output
  from the original five suites at `813cd64429deebb7498c6bf97f876ef4fb5f313d`
  and the successive failing tests before each change. The demo could not
  import StatusTone. New Alert names hit a missing glyph. The compiler
  emitted no `text-warning` utility. Testing 100% hue failed nine AA cases.
- `receipts/evidence/shared-status-tones/status.txt` records 1,245 passing
  tests. The 100 new ratios come from the actual Text classes across 25
  themes. Both minima were on Pearl Protocol canvas: 5.7277:1 for affirm
  and 5.6831:1 for warning. Transcripts omit machine paths and warnings.
- `receipts/evidence/shared-status-tones/consumer.txt` records the demo
  check after building Cypher. The first lint run flagged a shadowed name
  and a helper's scope. Correcting both cleared the errors.
- `receipts/evidence/shared-status-tones/docs.txt` records six passing tests.
  `receipts/evidence/shared-status-tones/stories.txt` records 15 passing
  stories with no violations in 15 axe audits.
- `packages/cypher/src/components/ui/alert.stories.tsx` and the Text story:
  Chromium and WebKit rendered Shared Status at 375 and 1200 CSS pixels
  across all 25 themes without horizontal scroll. The polite and urgent
  words matched the regions. Tab focused the first dismiss button in
  Dismissible and Enter removed its notice with reduced motion enabled.
  On both widths, original Tones markup and Chromium screenshots matched
  the base exactly. Review images outside Git include `chromium-alert-375-18.png`
  and `chromium-text-1200-18.png` for Pearl Protocol.

## Accepted risks

- Tailwind's existing color reset still clears definitions before the import.
  Put app overrides in `@theme` after importing Cypher. The test compiles
  this ordering. Mixing towards ink protects Text, not arbitrary utilities.
- `packages/cypher/src/components/ui/alert.test.tsx` expands the original
  cases with a fifth silhouette. No original assertions were removed.

## Confidence

The package consumer and rendered checks exercise both names and behavior.
The announcement checks inspect roles and hidden text, not audio from a
screen reader. Custom themes need their own contrast measurements.

## Reviewer Guidance

Check Content / Alert / Shared Status for the square mark and distinct words.
Compare the two backgrounds in Primitives / Text / Shared Status. Existing
snapshot stories should not change. Visual approval remains with maintainers.
