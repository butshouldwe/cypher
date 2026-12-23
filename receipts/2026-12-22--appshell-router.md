---
slice: appshell-router
branch: fix/appshell-router
pr: 0
repository: butshouldwe/cypher
created: '2026-12-22'
kind: fix
files:
  - .changeset/app-shell-navigation.md
  - README.md
  - packages/cypher/src/components/ui/sidebar.test.tsx
  - packages/cypher/src/components/ui/sidebar.tsx
  - receipts/2026-12-22--appshell-router.md
  - receipts/evidence/appshell-router/sidebar.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: sidebar
    run: 'cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/ui/sidebar.test.tsx'
    transcript: receipts/evidence/appshell-router/sidebar.txt
---

## Interpretation

In butshouldwe/cypher#51 an `AppShell` link always loads a new document,
because `onSelect` gets no click event to cancel. Both navigation landmarks
also have a fixed name.

## Decision

Pass the click event and the original item to `onSelect`, then close the mobile
drawer. The app decides how to treat modified clicks. A router dependency or a
link wrapper was not needed. `navLabel` names both landmarks and defaults to
`Primary`.

## Invariants

- `onSelect` receives the click and the original item, and can cancel the link.
  The drawer still closes. Both landmarks use `navLabel`. The probe needs a
  build of the workspace dependencies first.
  probe: `cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/ui/sidebar.test.tsx`

## Verification

- `packages/cypher/src/components/ui/sidebar.test.tsx`: the new tests on the
  old component gave 3 failures and 6 passes. All 9 pass with the change. The
  5 older cases were not edited.
- `packages/cypher/src/components/ui/sidebar.tsx`: in Chromium at 375px, a
  click on the published 0.4.1 package loaded a second document. With the
  change and the README handler, the router ran once in the same document and
  the drawer closed. Modified clicks still opened a second page.
- `README.md`: the example passed strict TypeScript checking against the
  packed library, as did a handler that takes no arguments.

## Accepted risks

- Cypher maintainers: a handler with an optional first argument now gets the
  click event in it. Wrap it, for example `() => close()`.
- Cypher maintainers: at 375px in a test app, the sticky mobile bar covers the
  open drawer's title and Close button. Version 0.4.1 does the same, and this
  change does not fix it.

## Confidence

The browser checks cover Chromium on Linux. They do not cover Safari or a
physical phone.

## Reviewer Guidance

Check the callback order in `packages/cypher/src/components/ui/sidebar.tsx`:
`onSelect` runs first, then the drawer closes.
