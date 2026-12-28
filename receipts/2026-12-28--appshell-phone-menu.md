---
slice: appshell-phone-menu
branch: feat/appshell-phone-menu
pr: 0
repository: butshouldwe/cypher
created: '2026-12-28'
files:
  - .changeset/appshell-phone-menu.md
  - .fallowrc.jsonc
  - README.md
  - packages/cypher/.size-limit.cjs
  - packages/cypher/README.md
  - packages/cypher/scripts/native-import.test.mjs
  - packages/cypher/src/app-shell.tsx
  - packages/cypher/src/components/ui/app-shell.stories.tsx
  - packages/cypher/src/components/ui/sidebar.test.tsx
  - packages/cypher/src/components/ui/sidebar.tsx
  - packages/cypher/src/entries/internal/menu.tsx
  - packages/cypher/src/entries/internal/shell.tsx
  - packages/cypher/src/index.test.ts
  - packages/cypher/surface-facts.json
  - packages/cypher/tsdown.config.ts
  - receipts/2026-12-28--appshell-phone-menu.md
  - receipts/evidence/appshell-phone-menu/eager-control.txt
  - receipts/evidence/appshell-phone-menu/entries.txt
  - receipts/evidence/appshell-phone-menu/retry.txt
  - receipts/evidence/appshell-phone-menu/sidebar.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: sidebar
    run: 'pnpm -C packages/cypher exec vitest run src/components/ui/sidebar.test.tsx'
    transcript: receipts/evidence/appshell-phone-menu/sidebar.txt
  - name: entries
    run: 'pnpm -C packages/cypher exec vitest run src/index.test.ts'
    transcript: receipts/evidence/appshell-phone-menu/entries.txt
  - name: retry
    run: 'cd packages/cypher && node --test scripts/native-import.test.mjs'
    transcript: receipts/evidence/appshell-phone-menu/retry.txt
---

## Interpretation

In `butshouldwe/cypher` #65, desktop users download the drawer for a phone
menu they may never see. Offer a smaller initial load without imposing an
asynchronous first press on existing apps.

## Decision

`/app-shell` is a standalone build entry like `/icons`. The existing wildcard
resolves it. The existing `./entries/*` exclusion keeps the shared view and
loader helper private. Root and `/ui` keep the same eager component. Putting
a dynamic import in their graph can make even unrelated imports larger when
esbuild splits shared chunks. The family generator still reads only the root.

The shell shares its markup, nav callbacks and types. The left drawer already
provides safe-area padding. The new entry observes the rendered button rather
than hard-coding a breakpoint. It warms the drawer when idle (timer fallback),
on pointer entry or on focus. Only a press shows progress or announces failure.
A failed request clears the cache. The first successful press mounts the drawer
closed before opening it. It stays mounted for dismissal and focus restoration.

## Invariants

- Both shells retain the same navigation behavior. Pending is not expanded.
  probe: `pnpm -C packages/cypher exec vitest run src/components/ui/sidebar.test.tsx`
- Only the standalone entry provides the on-demand shell.
  probe: `pnpm -C packages/cypher exec vitest run src/index.test.ts`
- After a package build, a failed import leaves a working retry.
  probe: `cd packages/cypher && node --test scripts/native-import.test.mjs`

## Verification

- `receipts/evidence/appshell-phone-menu/eager-control.txt` records the red
  control: re-exporting the eager shell failed the identity check. The private
  directory was also missing. Transcripts retain selected lines and exit codes.
- `packages/cypher/src/index.test.ts` passed 54 cases including private path
  rejection. The packed entry resolved in Node and TypeScript NodeNext.
- `packages/cypher/src/components/ui/sidebar.test.tsx` passed 20 cases.
  `cd packages/cypher && node --test scripts/native-import.test.mjs` passed five.
- `pnpm -C packages/cypher size` measured 54.48 kB for the new single-file
  entry. The 60 kB cap rounds roughly 10% headroom up to a whole kB.
  No other limit changed. This check includes the deferred code.
- `packages/cypher/src/app-shell.tsx` in a packed Vite 8 consumer without
  React in the bundle used about 23.8 kB gzip initially versus 46.1 kB for
  `/ui`. With React and hydration it used about 91.5 versus 113.4 kB.
  The drawer moved out of the initial chunk only for the new entry.
- `packages/cypher/src/components/ui/app-shell.stories.tsx` passed both
  Chromium plays. The separate production probe tested real chunk aborts
  in Chromium and WebKit at 375px, along with idle preload, double press,
  navigation, widening, focus trap, Escape, return focus and slide exit.
  See the review packet for the script, network logs and screenshots
  (`screenshots.zip`, including `head/app-shell-chromium-error.png`).

## Accepted risks

- Offline apps need to cache the chunk and its dependencies or stay eager.
  Browsers and service workers can differ in how they cache failed imports.
- A split esbuild app using the new shell with `Badge` from `/ui` loaded the
  drawer through a shared chunk. Consumers should measure their actual graph.
- `packages/cypher/src/components/ui/sidebar.test.tsx` retains the immediate
  expansion check for eager imports and tests the waiting interval separately.
  The router spy cancels the default hash change to isolate the next case.
- `packages/cypher/src/index.test.ts` retains all family and alias checks,
  adds the private directory and checks the standalone entry separately.

## Confidence

The measurements cover these two production bundlers and the browser builds
in the review packet, not every consumer, physical device or screen reader.

## Reviewer Guidance

Compare the network waterfall at desktop and phone widths. On a slow network,
press twice and navigate before the download finishes. The menu must not open
on the new page. Abort once and retry without reloading the page.
