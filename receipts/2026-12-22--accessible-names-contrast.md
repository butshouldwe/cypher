---
slice: accessible-names-contrast
branch: fix/accessible-names-contrast
pr: 0
repository: butshouldwe/cypher
created: '2026-12-22'
kind: fix
control:
  base: 347aa27af5976c312d933d021c12add7736736b3
  head: c6c2c2f97fabb35fe08b8ae9010aa7dd92b5b8d7
  run: '( set -o pipefail; for f in packages/cypher/src/components/ui/badge-contrast.test.ts packages/cypher/src/components/ui/field.test.tsx packages/cypher/src/components/ui/dialog.test.tsx packages/cypher/src/components/ui/tabs.test.tsx packages/cypher/src/components/ui/popover.test.tsx packages/cypher/src/components/ui/accordion.test.tsx packages/cypher/src/components/ui/link.test.tsx; do git show c6c2c2f97fabb35fe08b8ae9010aa7dd92b5b8d7:$f > $f || exit 2; done; NO_COLOR=1 pnpm -C packages/cypher exec vitest run src/components/ui/badge-contrast.test.ts src/components/ui/field.test.tsx src/components/ui/dialog.test.tsx src/components/ui/tabs.test.tsx src/components/ui/popover.test.tsx src/components/ui/accordion.test.tsx src/components/ui/link.test.tsx --reporter=verbose --retry=0 2>&1 | awk ''/^ +×|Test Files|  Tests /{print}'' )'
  base_transcript: receipts/evidence/accessible-names-contrast/base.txt
  head_transcript: receipts/evidence/accessible-names-contrast/head.txt
files:
  - .changeset/accessible-component-names.md
  - .changeset/external-link-announcement.md
  - .changeset/field-hint.md
  - .changeset/solid-warning.md
  - packages/cypher/src/components/stretch/stretch.test.tsx
  - packages/cypher/src/components/ui/accordion.stories.tsx
  - packages/cypher/src/components/ui/accordion.test.tsx
  - packages/cypher/src/components/ui/accordion.tsx
  - packages/cypher/src/components/ui/badge-contrast.test.ts
  - packages/cypher/src/components/ui/badge.variants.ts
  - packages/cypher/src/components/ui/dialog.stories.tsx
  - packages/cypher/src/components/ui/dialog.test.tsx
  - packages/cypher/src/components/ui/dialog.tsx
  - packages/cypher/src/components/ui/field.stories.tsx
  - packages/cypher/src/components/ui/field.test.tsx
  - packages/cypher/src/components/ui/field.tsx
  - packages/cypher/src/components/ui/link.stories.tsx
  - packages/cypher/src/components/ui/link.test.tsx
  - packages/cypher/src/components/ui/link.tsx
  - packages/cypher/src/components/ui/popover.stories.tsx
  - packages/cypher/src/components/ui/popover.test.tsx
  - packages/cypher/src/components/ui/popover.tsx
  - packages/cypher/src/components/ui/tabs.stories.tsx
  - packages/cypher/src/components/ui/tabs.test.tsx
  - packages/cypher/src/components/ui/tabs.tsx
  - receipts/2026-12-22--accessible-names-contrast.md
  - receipts/evidence/accessible-names-contrast/base.txt
  - receipts/evidence/accessible-names-contrast/head.txt
  - receipts/evidence/accessible-names-contrast/stories.txt
depends_on: []
supersedes: []
gate_config: []
risk_surface:
  tier: execution-only
probes:
  - name: storybook-stories
    run: '( set -o pipefail; CI=true pnpm -C apps/docs test:stories 2>&1 | awk ''/Test Files|  Tests |stories; expected|^Expected failure/{print}'' )'
    transcript: receipts/evidence/accessible-names-contrast/stories.txt
---

## Interpretation

Target repository: `butshouldwe/cypher`. Four open accessibility issues need a
fix: solid warning Badge contrast (#5), the Field hint that disappears behind an
error (#58), fixed names and heading levels (#59), and external links that open a
new tab without saying so (#60).

## Decision

- The solid warning Badge mixes 20% of the theme ink into its fill. A change to
  the shared status color was rejected, because other components use it.
- Field keeps the hint on screen during an error. Removing the hint from
  `aria-describedby` was rejected, because people need the format guidance most
  when their input is wrong.
- Dialog, Popover and AccordionItem get optional props. Their defaults stay the
  same. Tabs sends `aria-label` and `aria-labelledby` to the tab list.
- External links add a visually hidden suffix. A prop localizes it.

## Invariants

The probe runs from the repository root after `pnpm install`, a build of
`packages/cypher` and a Chromium install.

- Every solid Badge tone reaches 4.5:1 in every shipped theme, both Field
  descriptions resolve, and each new prop reaches the right element.
  probe: `pnpm -C packages/cypher exec vitest run src/components/ui`

## Verification

- `receipts/evidence/accessible-names-contrast/base.txt`: the new tests on the
  old components. 13 fail, exit 1.
- `receipts/evidence/accessible-names-contrast/head.txt`: the same command on the
  fix. All 246 pass, exit 0.
- `receipts/evidence/accessible-names-contrast/stories.txt`: 639 stories in
  Chromium, exit 0. The one expected failure is Command Palette search.

## Accepted risks

- Cypher maintainers: the solid warning fill changes in every theme, not only in
  the two that failed. One rule for all themes is simpler to keep correct.
- Cypher maintainers: `packages/cypher/src/components/ui/field.test.tsx` no
  longer asserts that the hint disappears during an error. That behavior was the
  bug in #58. The new assertions check that both descriptions resolve.
- Cypher maintainers: `packages/cypher/src/components/stretch/stretch.test.tsx`
  expects the longer link name in PDFViewer.
- Cypher maintainers: a link with its own `aria-label` replaces the hidden
  suffix, so the caller must include the warning.

## Confidence

The contrast test reads the shipped theme tokens. The browser evidence covers
Chromium on Linux. It does not cover a screen reader or a physical phone.

## Reviewer Guidance

Look at the solid warning Badge in a light theme and a dark theme first. Then
read the migration table in the pull request.
