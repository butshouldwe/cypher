---
slice: drawer-close-export
branch: feat/drawer-close-export
pr: 0
repository: butshouldwe/cypher
created: '2026-12-28'
files:
  - .changeset/drawer-close-export.md
  - apps/docs/src/component-docs.test.mjs
  - packages/cypher/package.json
  - packages/cypher/src/components/ui/drawer.tsx
  - packages/cypher/src/entries/ui.ts
  - packages/cypher/src/index.test.ts
  - packages/cypher/src/index.ts
  - receipts/2026-12-28--drawer-close-export.md
  - receipts/evidence/drawer-close-export/import.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: drawer-close-identity
    run: "cd packages/cypher && node --input-type=module -e 'import { DrawerClose } from \"@butshouldwe/cypher\"; import { DrawerClose as ui } from \"@butshouldwe/cypher/ui\"; if (!DrawerClose || DrawerClose !== ui) throw Error(\"DrawerClose mismatch\"); console.log(\"Same DrawerClose\");'"
    transcript: receipts/evidence/drawer-close-export/import.txt
---

## Interpretation

The Drawer footer examples use a close control that applications could not
import from the root or UI entry. Expose that part and its props, and declare
a supported Node runtime for consumers, separately from the build tools.

## Decision

Re-export the existing control and use its own props type. A wrapper would
change component identity. Keep the workspace and CI on Node 26. The
[Node release schedule](https://github.com/nodejs/Release/blob/main/schedule.json)
lists end dates of 2026-04-30 for 20 and 2027-04-30 for 22. Both ran the
package, but 22 is the oldest tested line still supported on 2026-12-28.

## Invariants

- Both public entries expose the same DrawerClose. Run after building Cypher.
  probe: `cd packages/cypher && node --input-type=module -e 'import { DrawerClose } from "@butshouldwe/cypher"; import { DrawerClose as ui } from "@butshouldwe/cypher/ui"; if (!DrawerClose || DrawerClose !== ui) throw Error("DrawerClose mismatch"); console.log("Same DrawerClose");'`
  red: `pnpm -C packages/cypher exec vitest run src/index.test.ts -t DrawerClose`
  expect: "expected undefined to be"
  Run the new test against the source at a3ff7e08725df7bbe4da0b7018297ff53cb64cec.

## Verification

- `packages/cypher/src/index.test.ts` failed on the base with an undefined
  export. The barrel, drawer and surface facts suites passed all 69 tests
  after regenerating the UI entry. The native ESM check also went from a
  missing export to the same component in both locations.
- `pnpm -C packages/cypher pack` supplied the tarball for an isolated npm
  install with React 19. A strict TSX consumer using both components and
  both props types failed with TS2305 and TS2724 before and passed after.
- `packages/cypher/package.json` exposed 18 explicit and 341 wildcard JS
  paths in each clean package. All 359 imported on Node 20.20.2, 22.0.0,
  22.24.0, 24.24.0 and 26.12.1. The JSON export imported with a type
  attribute. CSS and favicons resolved as assets, not JavaScript.
- `npm pack --dry-run --json` reported the same checksum as the real pack.
  The dry run lists files, not engines. The npm and pnpm tarball manifests
  and the installed manifest each declare Node >=22.

## Accepted risks

- Older Node installations may warn or reject the package in strict mode.
  Passing imports on 20 does not extend upstream support.
- In `apps/docs/src/component-docs.test.mjs`, DrawerClose joins DialogClose
  in the exact shared-example inventory. It appears in Drawer’s WithFooter
  and LongScroll stories, not a separate docs entry. The type inventory
  gains DrawerCloseProps. Neither inventory drops an existing name.

## Confidence

The consumer checks exercise installed files rather than source aliases.
They measure native ESM loading, not every browser interaction on each Node line.

## Reviewer Guidance

Check the footer action in Drawer’s WithFooter example. No visual changes are
intended. Existing imports need no migration. Consumers on Node 20 should
upgrade to a supported Node release before updating Cypher.
