---
slice: saved-theme-paint
branch: fix/saved-theme-paint
pr: 0
repository: butshouldwe/cypher
created: '2026-12-22'
kind: fix
control:
  base: c5d861125521add9e9d472ed2dab9ecf4ddbb1b5
  head: 7786316a03714355e76ce77b789ce3cb8c145fe2
  run: 'set -o pipefail; export pnpm_config_package_import_method=copy; pnpm install --frozen-lockfile --prefer-offline >/dev/null 2>&1 && git restore --source=7786316a03714355e76ce77b789ce3cb8c145fe2 -- packages/cypher/src/components/ui/theme-switcher.test.tsx && cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/components/ui/theme-switcher.test.tsx 2>/dev/null | awk "/^(not )?ok |message:/"'
  base_transcript: receipts/evidence/saved-theme-paint/base.txt
  head_transcript: receipts/evidence/saved-theme-paint/head.txt
files:
  - receipts/evidence/saved-theme-paint/base.txt
  - receipts/evidence/saved-theme-paint/head.txt
  - .changeset/early-theme.md
  - apps/docs/src/Themes.mdx
  - apps/docs/src/component-docs.test.mjs
  - packages/cypher/scripts/check-theme-tokens.test.mjs
  - packages/cypher/src/components/ui/theme-switcher.test.tsx
  - packages/cypher/src/components/ui/theme-switcher.tsx
  - packages/cypher/src/entries/theme.ts
  - packages/cypher/src/index.ts
  - packages/cypher/src/theme/saved.test.ts
  - packages/cypher/src/theme/saved.ts
  - receipts/2026-12-22--saved-theme-paint.md
  - receipts/evidence/saved-theme-paint/theme.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: theme
    run: 'cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/theme/saved.test.ts src/components/ui/theme-switcher.test.tsx'
    transcript: receipts/evidence/saved-theme-paint/theme.txt
---

## Interpretation

In butshouldwe/cypher#57 `ThemeSwitcher` restores a saved theme after React
mounts, so a returning reader can see the default theme first.

## Decision

Add `applySavedTheme`, which sets `data-theme` before the page paints. It
accepts only Cypher's own theme ids. `ThemeSwitcher` keeps restoring any id in
its `themes` list, so custom themes still work. The Themes guide has an inline
script for server-rendered pages.

## Invariants

- A saved id wins over the fallback. A stale id or blocked storage does not
  throw. The early call never writes to storage. The picker hydrates without a
  mismatch and restores a custom id from its own list. The probe needs a build
  of the workspace dependencies first.
  probe: `cd packages/cypher && node_modules/.bin/vitest run --reporter=tap-flat src/theme/saved.test.ts src/components/ui/theme-switcher.test.tsx`

## Verification

- `packages/cypher/src/theme/saved.ts`: in Chromium at 6x CPU slowdown, with
  `core` as the page default and `cypher` saved, the old build painted `core`
  first. With the early call or the inline script the first paint was `cypher`.
- `packages/cypher/src/components/ui/theme-switcher.tsx`: with the theme set
  early, the old picker logged a hydration mismatch in both variants. The new
  one logged none.
- `packages/cypher/src/components/ui/theme-switcher.test.tsx`: an earlier
  version of this change ignored a saved custom theme. The test for that case
  failed on that version and passes now.

## Accepted risks

- Cypher maintainers: without an early call, the first frame still shows the
  default theme. Apps must opt in.
- Cypher maintainers: the server cannot read browser storage, so its HTML marks
  the first theme as selected until hydration.
- Cypher maintainers: when the saved theme is first in the list and the page
  shows another one, the picker now applies it and calls `onThemeChange` once.

## Confidence

The first-paint checks cover Chromium on Linux. Resting renders were also
compared in WebKit.

## Reviewer Guidance

Check the name and options of `applySavedTheme` in
`packages/cypher/src/theme/saved.ts`. They are new public API.
