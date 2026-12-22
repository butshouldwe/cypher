---
slice: react-types-peer
branch: fix/react-types-peer
pr: 0
repository: butshouldwe/cypher
created: '2026-12-22'
files:
  - .changeset/argus-react-types.md
  - .changeset/cypher-react-types.md
  - packages/argus-base/package.json
  - packages/argus/package.json
  - packages/cypher/package.json
  - receipts/2026-12-22--react-types-peer.md
  - receipts/evidence/react-types-peer/manifests.txt
  - scripts/react-types-peer.test.mjs
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: manifests
    run: 'set -o pipefail; for p in cypher argus argus-base; do (cd packages/$p && node --test --test-reporter=tap ../../scripts/react-types-peer.test.mjs | grep -E "^(ok|not ok)") || exit 1; done'
    transcript: receipts/evidence/react-types-peer/manifests.txt
---

## Interpretation

butshouldwe/cypher#62 reports false prop errors when another package in a pnpm
workspace still uses React 18 types. The issue names Cypher. Both Argus
packages ship declarations that import `react` too, and both failed in the
same test workspace.

## Decision

Declare `@types/react` `^19.0.0` as an optional peer in all three packages.
No `@types/react-dom` peer: none of the shipped declarations import
`react-dom`.

## Invariants

- A published package whose declarations import `react` declares the optional
  peer. The probe needs a build first.
  probe: `set -o pipefail; for p in cypher argus argus-base; do (cd packages/$p && node --test --test-reporter=tap ../../scripts/react-types-peer.test.mjs | grep -E "^(ok|not ok)") || exit 1; done`

## Verification

- `packages/cypher/package.json`, `packages/argus/package.json` and
  `packages/argus-base/package.json`: an isolated pnpm workspace had
  `@types/react` 18.3.23 at the root and 19.3.3 in the app. With the packages
  published on npm, `tsc --noEmit` reported four TS2322 errors. With packages
  packed from this change it reported none.
- `tsc --noEmit --traceResolution` in that workspace: imports of `react` that
  resolved to 18.3.23 fell from 226 to 2. The two left come from
  `@floating-ui/react-dom` and `@tanstack/react-table`.
- Every packed file except `package.json` is identical to the npm release.
- A JavaScript app installed the changed packages without `@types/react` and
  without a warning about it.
- `scripts/react-types-peer.test.mjs`: fails in each package with the old
  manifest and passes with the new one.

## Accepted risks

- Cypher maintainers: `@floating-ui/react-dom` and `@tanstack/react-table` do
  not declare this peer. The test app does not use `DataTable`, so errors
  through TanStack's types are not ruled out.

## Confidence

High for `Button` and the two Argus `Root` components, which were tested
directly. The change is package metadata, so other components resolve React
types the same way.

## Reviewer Guidance

Check the peer range and the `optional` flag in the three manifests. Expect no
visual change in Chromatic.
