---
slice: appshell-drawer-header
branch: fix/appshell-drawer-header
pr: 0
repository: butshouldwe/cypher
created: '2026-12-23'
kind: fix
control:
  base: 46230d866f546227c8d3a16009b83af65a34db5e
  head: 9b149912df52e0dece875656be9aa1f290e56e41
  run: 'set -o pipefail; export NO_COLOR=1 pnpm_config_package_import_method=copy; git checkout -q 9b149912df52 -- packages/cypher/src/components/ui/sidebar.stories.tsx && pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 && pnpm --filter ''@butshouldwe/cypher...'' build >/dev/null 2>&1 && pnpm -C apps/docs test:stories sidebar.stories.tsx 2>&1 | grep -E ''Default|Snapshot|Mobile Menu Open|expected \{ title|Test Files|Tests |stories;'' | grep -vE ''FAIL|Failed Tests'''
  base_transcript: receipts/evidence/appshell-drawer-header/base.txt
  head_transcript: receipts/evidence/appshell-drawer-header/head.txt
files:
  - .changeset/appshell-drawer-header.md
  - packages/cypher/src/components/ui/sidebar.stories.tsx
  - packages/cypher/src/components/ui/sidebar.variants.ts
  - receipts/2026-12-23--appshell-drawer-header.md
  - receipts/evidence/appshell-drawer-header/base.txt
  - receipts/evidence/appshell-drawer-header/head.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: mobile-menu-open
    run: 'set -o pipefail; export NO_COLOR=1 pnpm_config_package_import_method=copy; git checkout -q 9b149912df52 -- packages/cypher/src/components/ui/sidebar.stories.tsx && pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 && pnpm --filter ''@butshouldwe/cypher...'' build >/dev/null 2>&1 && pnpm -C apps/docs test:stories sidebar.stories.tsx 2>&1 | grep -E ''Default|Snapshot|Mobile Menu Open|expected \{ title|Test Files|Tests |stories;'' | grep -vE ''FAIL|Failed Tests'''
    transcript: receipts/evidence/appshell-drawer-header/head.txt
---

## Interpretation

On a phone, opening the AppShell menu should expose its title and Close button.
In butshouldwe/cypher the sticky bar instead covered both, as noted in the
[AppShell navigation receipt](2026-12-22--appshell-router.md).

## Decision

Isolate the shell's stacking context. Its sticky bar keeps its local z-index
above scrolling content, but no longer paints over the later body portal.
Raising Drawer instead could put it above popups opened inside it.

## Invariants

- The centers of the drawer title and Close button hit their respective elements
  or descendants in a mobile viewport. The story leaves the drawer open.
  probe: `pnpm -C apps/docs test:stories sidebar.stories.tsx`

## Verification

- `packages/cypher/src/components/ui/sidebar.stories.tsx`: with dependencies, the
  library build and Chromium installed, run the command above on both revisions. On
  the base, use only the head's story file with the unchanged component. Both targets
  returned false there; all three stories passed on the implementation with zero axe
  violations. The transcripts retain the assertion and summary, not the DOM dump.
- `packages/cypher/src/components/ui/sidebar.variants.ts`: a separate Chromium
  consumer of the built package had no host isolation. At 375px in Core the title
  (71.5, 38), Close (289.4, 38) and backdrop (369, 20) hit the bar before and their
  intended targets after. The paired captures are named `before-375.png` and
  `after-375.png`.
- `packages/cypher/src/components/ui/sidebar.tsx`: at 320, 375 and 768px in Core and
  Architect, with regular and reduced motion, pointer Close, Escape and backdrop
  presses each returned focus to Open navigation. The bar stayed on top after 300px of
  scrolling. At 1200px the rail stayed 256px wide and collapsed to 64px on both
  builds.
- `packages/cypher/src/components/ui/drawer.tsx`: Select and Popover appeared over the
  drawer. A full Dialog and a Toast both won hit tests against the bar. The Toast
  normally sits at the bottom; a 100px-tall viewport forced overlap.

## Accepted risks

- Shell descendants can no longer use a high z-index to cover siblings outside
  the shell. This change does not address elevated elements outside AppShell,
  such as a standalone sticky Table header. No popup z-index changes.

## Confidence

Chromium verified the hit targets and actual dismissals separately. The story
checks hit targets, not pointer dispatch. No physical phone was tested.

## Reviewer Guidance

Open Complex / App Shell / Mobile Menu Open. Check the title and Close at the
upper edge, then dismiss and check focus. The new story inherits disabled
snapshots; no change is expected to the existing desktop snapshot.
