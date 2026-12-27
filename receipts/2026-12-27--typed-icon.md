---
slice: typed-icon
branch: feat/typed-icon
pr: 0
repository: butshouldwe/cypher
created: '2026-12-27'
kind: feature
files:
  - .changeset/typed-icon.md
  - .fallowrc.jsonc
  - AGENTS.md
  - README.md
  - apps/docs/package.json
  - apps/docs/scripts/check-icon-bundle.mjs
  - apps/docs/src/component-docs.test.mjs
  - packages/cypher/LICENSE-Material-Symbols.txt
  - packages/cypher/README.md
  - packages/cypher/THIRD_PARTY_NOTICES.md
  - packages/cypher/package.json
  - packages/cypher/scripts/generate-icons.mjs
  - packages/cypher/src/components/ui/icon.stories.tsx
  - packages/cypher/src/components/ui/icon.test.tsx
  - packages/cypher/src/components/ui/icon.tsx
  - packages/cypher/src/entries/ui.ts
  - packages/cypher/src/icons.ts
  - packages/cypher/src/index.ts
  - packages/cypher/surface-facts.json
  - packages/cypher/tsdown.config.ts
  - receipts/2026-12-27--typed-icon.md
  - receipts/evidence/typed-icon/before.txt
  - receipts/evidence/typed-icon/bundle.txt
  - receipts/evidence/typed-icon/render.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: render
    run: 'pnpm -C packages/cypher exec vitest run src/components/ui/icon.test.tsx'
    transcript: receipts/evidence/typed-icon/render.txt
---

## Interpretation

Issue #54 in `butshouldwe/cypher` asks for a typed icon that cannot show a
ligature as text or wait for an icon font. A screen using one symbol should
ship one path. Existing controls keep their own glyphs and accessible names.

## Decision

Import `search` from `@butshouldwe/cypher/icons` and pass it once as
`<Icon icon={search} />`. A string lookup in a shared map kept every path.
One module per symbol also worked, but separate constants in one ESM entry
allow the same pruning. The component imports only the type. The generator
emits `IconData` as a union of the exported values so the declaration build
does not expose a synthetic namespace as an extra icon.

The SVG uses the source grid, inherits text color and has no tab stop. The
button supplies the label. The In Context story uses the navigation item's
icon, Alert content, EmptyState status and Button children. Alert retains its
own severity glyph. No runtime dependency or existing size limit changes.

## Invariants

- Each export renders its own path. The hidden SVG uses the requested size
  and class without adding a focus target or text.
  probe: `pnpm -C packages/cypher exec vitest run src/components/ui/icon.test.tsx`
- An imported symbol works. A string, an arbitrary path and a misspelled
  symbol fail the type contract in `packages/cypher/src/components/ui/icon.test.tsx`.
  probe: `pnpm -C packages/cypher typecheck`

## Verification

Base: `98f4fa6598f8ce25593bcbe757b816f6ddfe06cd`. Head: `feat/typed-icon`,
pinned by the receipt link in the pull request. After the rebase onto #118,
`apps/docs/src/component-docs.test.mjs` checks Badge `series` and `tone`
separately from the three Icon props. Regenerating the surface facts left
`packages/cypher/surface-facts.json` unchanged.

- `receipts/evidence/typed-icon/before.txt` shows the new renderer and tests
  against the earlier string exports, before regeneration. All 24 path checks
  failed. `receipts/evidence/typed-icon/render.txt` shows all 26 tests passing.
  The transcripts select result lines and omit machine paths and warnings.
- `pnpm exec turbo build --filter=@butshouldwe/cypher` built the package.
  `pnpm -C apps/docs check:icons` compared two production Vite consumers with
  React external. `receipts/evidence/typed-icon/bundle.txt` records 9,353 bytes
  (3,551 gzip) and all 24 paths for a runtime lookup versus 665 bytes (449
  gzip) and just `home` for the named import. The check compares path data
  in all emitted JavaScript chunks, not export names.
- `packages/cypher/README.md` contains the example checked against the built
  declarations. The same consumer accepted an `IconData` prop and the full
  list of values. TypeScript rejected `serach` (TS2724) and a string (TS2322).
- `pnpm -C packages/cypher generate:icons` uses the revision and instructions
  in `packages/cypher/THIRD_PARTY_NOTICES.md`. Comparing the built exports to
  the upstream SVGs matched all 24 paths. The local package archive contained
  the attribution, the unchanged 11,357-byte Apache license and the MIT license.
- `pnpm -C apps/docs exec vitest run src/component-docs.test.mjs` passed six
  tests. The Icon entry includes a summary and the `icon`, `size` and
  `className` rows. `pnpm -C apps/docs test:stories ui/icon.stories` passed
  three stories with zero violations in three axe audits.
- `packages/cypher/src/components/ui/icon.stories.tsx` rendered at 375 and
  1280 CSS pixels with reduced motion. Each catalogue had 24 distinct paths
  at 16, 20 and 24 pixels. Computed fill matched the parent text color in the
  ten gallery themes, HUD and Chromium forced colors. WebKit covered Cypher.
  No external origins or browser errors appeared. In both engines Tab reached
  Extensions and Refresh extensions on desktop. On mobile, Enter opened the
  drawer, Escape returned focus to its trigger and Tab reached Refresh.
  Review images include `chromium-cypher-375.png`, `chromium-hud-1280.png`,
  `chromium-forced-1280.png` and `webkit-context-375.png` in `icon-pictures.zip`.

## Accepted risks

- A consumer indexing the entire module dynamically still pays for the
  catalogue. The byte counts describe these two builds, not every bundler.
- Icons are decorative. A control without text still needs an accessible
  name. Forced colors were emulated, not tested on a Windows device.

## Confidence

The checks exercise the package entry points and the rendered SVGs, not
only the source types. They do not cover custom colors chosen by an app or
substitute for a screen reader session.

## Reviewer Guidance

Compare the catalogue's three sizes and the focus ring in In Context. Only
Primitives / Icon / Catalogue adds a Chromatic capture. Check the upstream
notice and repeat the bundle comparison after building the package.
