---
slice: deps-refresh
pr: 0
repository: butshouldwe/cypher
created: 2026-12-04
files:
  - .changeset/refresh-cypher-dependencies.md
  - .oxfmtrc.json
  - .public-export-source
  - apps/argus-base-demo/package.json
  - apps/argus-demo/package.json
  - apps/demo/package.json
  - apps/docs/package.json
  - package.json
  - packages/argus-base/package.json
  - packages/argus/package.json
  - packages/cypher/package.json
  - packages/tokens/package.json
  - pnpm-lock.yaml
  - receipts/2026-12-04--deps-refresh.md
  - receipts/evidence/deps-refresh/exporter-corpus.txt
  - receipts/evidence/deps-refresh/format.txt
  - receipts/evidence/deps-refresh/frozen.txt
  - receipts/evidence/deps-refresh/lint.txt
  - receipts/evidence/deps-refresh/publish.txt
  - receipts/evidence/deps-refresh/quickstart-tests.txt
  - receipts/evidence/deps-refresh/quickstart.txt
  - receipts/evidence/deps-refresh/size.txt
  - receipts/evidence/deps-refresh/storybook.txt
  - receipts/evidence/deps-refresh/tests.txt
  - receipts/evidence/deps-refresh/typecheck.txt
  - receipts/evidence/deps-refresh/visual.txt
  - scripts/public-export-corpus.json
  - scripts/public-export-drift.py
  - scripts/public_export.py
  - scripts/test_shared_corpus.py
depends_on: []
supersedes: []
gate_config:
  - .oxfmtrc.json
  - .public-export-source
probes:
  - name: frozen
    run: pnpm install --frozen-lockfile
    transcript: receipts/evidence/deps-refresh/frozen.txt
  - name: lint
    run: pnpm lint
    transcript: receipts/evidence/deps-refresh/lint.txt
  - name: format
    run: pnpm format:check
    transcript: receipts/evidence/deps-refresh/format.txt
  - name: typecheck
    run: pnpm typecheck
    transcript: receipts/evidence/deps-refresh/typecheck.txt
  - name: tests
    run: pnpm test
    transcript: receipts/evidence/deps-refresh/tests.txt
  - name: size
    run: pnpm -C packages/cypher size
    transcript: receipts/evidence/deps-refresh/size.txt
  - name: publish
    run: pnpm publish:check
    transcript: receipts/evidence/deps-refresh/publish.txt
  - name: storybook
    run: pnpm -C apps/docs build
    transcript: receipts/evidence/deps-refresh/storybook.txt
  - name: quickstart-tests
    run: node --test packages/cypher/scripts/readme-quickstart.test.mjs
    transcript: receipts/evidence/deps-refresh/quickstart-tests.txt
  - name: quickstart
    run: node apps/docs/src/check-readme-quickstart.mjs ../verified-gates/quickstart-images
    transcript: receipts/evidence/deps-refresh/quickstart.txt
  - name: visual
    run: pnpm visual:check --base cad9b77fed5d470af7d037df91752027ba1186ed --all
    transcript: receipts/evidence/deps-refresh/visual.txt
  - name: exporter-corpus
    run: python3 -B -m unittest discover -s scripts -p test_shared_corpus.py
    transcript: receipts/evidence/deps-refresh/exporter-corpus.txt
---

# Cypher 0.4.0 dependency refresh

## Interpretation

Repository: `butshouldwe/cypher`. S3 Q1 limits the pre-release refresh to
minor and patch updates, with 0.x minor bumps treated as breaking. The base
is `cad9b77fed5d470af7d037df91752027ba1186ed`. The refresh stays local for
the publication and review gates.

## Decision

Updates the workspace set in one lockfile resolution using the existing
pnpm pin, release-age policy and range prefixes. Takes Storybook 11.0.1 GA
across its coupled add-ons and apps; leaves the isolated visual runner fixed
so the comparison uses one browser toolchain. Existing React peer ranges and
the TypeScript 7 CLI and TypeScript 6 AST aliases remain unchanged.

Cypher's Tailwind Merge range is the only published runtime manifest change;
it carries a patch changeset. Argus and Argus Base get no changeset because
only their development tools change. No package version, export, package
metadata, or publishing workflow changes.

The local pre-push export-copy check reported an already stale base. The
named sync refreshed the canonical copy and manifest in a separate commit.
The formatter excludes only the copied JSON corpus, which the copy gate
checks byte-for-byte. Without the exception `pnpm format:check` rejects
that exact file; reformatting it would fail the copy contract instead.

## Invariants

- The package still passes strict package lint and type-surface validation.
  probe: `pnpm publish:check`
- Hot import sizes stay under their existing caps; the caps are unchanged.
  probe: `pnpm -C packages/cypher size`

## Updates taken

| Package | From | To |
| --- | --- | --- |
| `@babel/core` | 8.1.3 | 8.1.5 |
| `@babel/eslint-parser` | 8.1.2 | 8.1.5 |
| `@csstools/css-parser-algorithms` | 4.0.0 | 4.0.3 |
| `@csstools/css-tokenizer` | 4.0.0 | 4.0.3 |
| `@storybook/addon-a11y` | 11.0.0-rc.0 | 11.0.1 |
| `@storybook/addon-docs` | 11.0.0-rc.0 | 11.0.1 |
| `@storybook/addon-mcp` | 11.0.0-rc.0 | 11.0.1 |
| `@storybook/addon-vitest` | 11.0.0-rc.0 | 11.0.1 |
| `@storybook/react` | 11.0.0-rc.0 | 11.0.1 |
| `@storybook/react-vite` | 11.0.0-rc.0 | 11.0.1 |
| `@tailwindcss/postcss` | 4.3.3 | 4.3.5 |
| `@tailwindcss/vite` | 4.3.3 | 4.3.5 |
| `@terrazzo/cli` | 2.8.0 | 2.11.0 |
| `@terrazzo/parser` | 2.8.0 | 2.11.0 |
| `@testing-library/react` | 16.3.2 | 16.3.3 |
| `@types/node` | 26.1.2 | 26.6.11 |
| `@types/react` | 19.2.18 | 19.3.3 |
| `@types/react-dom` | 19.2.4 | 19.3.0 |
| `chromatic` | 18.15.3 | 18.15.6 |
| `eslint` | 10.15.0 | 10.16.0 |
| `fallow` | 3.49.0 | 3.52.0 |
| `playwright` | 1.62.1 | 1.65.2 |
| `publint` | 0.3.22 | 0.3.25 |
| `react` | 19.2.8 | 19.3.1 |
| `react-dom` | 19.2.8 | 19.3.1 |
| `storybook` | 11.0.0-rc.0 | 11.0.1 |
| `tailwind-merge` | 3.6.0 | 3.7.3 |
| `turbo` | 2.10.8 | 2.11.13 |
| `vite` | 8.2.0 | 8.4.1 |

## Skipped compatible updates

| Package | Current | Tried | Why it was dropped |
| --- | --- | --- | --- |
| `@base-ui/react` | 1.6.0 | 1.9.0 | `CommandPalette` exceeds cap by 260 B. |
| `oxlint` | 1.94.0 | 1.96.0 | Effect patch rejects its native binding. |
| `oxlint-tsgolint` | 7.0.2007 | 7.0.2009 | Effect patch rejects its binary. |
| `ultracite` | 8.0.1 | 8.3.2 | New Oxlint and shared-preset peer mismatches. |

With Base UI 1.9 and old Tailwind Merge, `CommandPalette` still hit 64.57 kB
against 64.31 kB. Reverting Base UI and restoring Tailwind Merge 3.7.3 gave
62.44 kB. Both exact Base UI pins stay aligned to avoid two copies. The
Ultracite candidate wants newer Oxlint and Oxfmt; the shared preset pins
Ultracite 8.0.1. Revisit those four updates with the named follow-up work.

## Held major lines

Each row names the separate follow-up PR needed after 0.4.0. Size Limit and
its exact-peer preset must land together in their paired PR; Tailwind
Variants remains assigned to OSS hygiene bite 7.

| Package | Current | Latest | Reason to hold | Follow-up PR |
| --- | --- | --- | --- | --- |
| `motion` | 12.43.0 | 14.14.0 | [Changes prop filtering][motion] | Motion 14 |
| `@tanstack/react-table` | 8.21.3 | 9.3.1 | [ESM-only][table] | Table v9 |
| `@chenglou/pretext` | 0.0.8 | 1.0.0 | [Line args reordered][pretext] | Pretext 1 |
| `typescript` | 6.0.3 | 7.0.2 | [Native port][ts]; AST consumers | TS AST |
| `vitest` | 4.1.10 | 5.1.2 | [Removes deprecated entries][vitest] | Vitest 5 |
| `@vitejs/plugin-react` | 5.2.0 | 6.3.1 | [Drops Babel options][vite] | Vite React |
| `jsdom` | 29.1.1 | 31.0.1 | [Canvas switches to Skia][jsdom] | jsdom 31 |
| `size-limit` | 13.0.3 | 14.3.0 | [New bundler baseline][size] | Size Limit 14 |
| `@size-limit/preset-small-lib` | 12.1.0 | 14.3.0 | [Rolldown default][size] | Same PR |
| `tsdown` | 0.22.14 | 0.23.8 | [Config and defaults change][tsdown] | tsdown |
| `oxfmt` | 0.61.0 | 0.81.0 | [Formatting rules change][oxfmt] | Oxfmt |
| `cnfast` | 0.1.0 | 0.2.0 | [Merge engine rewritten][cnfast] | cnfast |
| `@effect/tsgo` | 0.70.0 | 0.74.3 | [Exact binary matching][tsgo] | Lint stack |
| `tailwind-variants` | 3.3.0 | 4.1.0 | [v4 migration][tv] | OSS hygiene 7 |

[motion]: https://github.com/motiondivision/motion/blob/main/CHANGELOG.md
[table]: https://tanstack.com/table/v9/docs/framework/react/guide/migrating
[pretext]: https://github.com/chenglou/pretext/blob/main/CHANGELOG.md
[ts]: https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/
[vitest]: https://github.com/vitest-dev/vitest/releases/tag/v5.0.0
[vite]: https://github.com/vitejs/vite-plugin-react/releases/tag/plugin-react%406.0.0
[jsdom]: https://www.npmjs.com/package/jsdom/v/31.0.1
[size]: https://github.com/ai/size-limit/blob/main/CHANGELOG.md
[tsdown]: https://github.com/rolldown/tsdown/releases/tag/v0.23.0
[oxfmt]: https://github.com/oxc-project/oxc/releases/tag/oxfmt_v0.81.0
[cnfast]: https://github.com/aidenybai/cnfast/blob/main/packages/cnfast/CHANGELOG.md
[tsgo]: https://www.npmjs.com/package/@effect/tsgo/v/0.74.3
[tv]: https://www.npmjs.com/package/tailwind-variants/v/4.1.0

TypeScript 6.0.3 is the held AST line, not the workspace CLI pin; the latter
was already 7.0.2 at the base. No aliases were collapsed or upgraded.

## Verification

Tested implementation: `47b41799d5ef60e037566f2eb2e220c8aaf78a67`.
Only this receipt and its transcript excerpts follow that revision.
- `pnpm install --frozen-lockfile`; lint, format and typecheck all pass.
- `pnpm test` passes all 2,943 tests across 212 files, including token a11y.
- `pnpm -C packages/cypher size` passes without moving any budget.
- `pnpm publish:check` passes publint and ATTW on all published packages.
- `pnpm -C apps/docs build` builds Storybook 11.0.1.
- `scripts/test_shared_corpus.py` passes against the synced export tool.
- `node apps/docs/src/check-readme-quickstart.mjs` passes from the packed
  tarball at 390 and 1280 CSS px, including keyboard focus in Core; quickstart
  regression tests also pass.
- `pnpm visual:check` renders both revisions in one Chromium:
  570 comparisons across 57 eligible stories and 10 themes.
  Changed Storybook captures: none. The full report and selected PNGs stay
  out of the repo and are attached to the local handoff.

## Accepted risks

- Existing peer warnings remain: Oxfmt 0.61 against Ultracite's >=0.71 and
  Size Limit 13 against preset 12. The Size Limit upgrade needs a new
  baseline, not a relaxed cap in this refresh.
- Local Chromium comparisons do not replace Chromatic review or a maintainer's
  decision to accept a visual change.

## Confidence

The version inventory is based on `pnpm outdated -r` at the pinned base.
Direct resolutions for every held major and failed candidate were compared
between lockfiles; the pnpm bootstrap and workspace policy are identical.

## Reviewer Guidance

Check the Storybook family together rather than reviewing each add-on alone.
Review the changed capture identities against Chromatic, and keep the
follow-up Base UI bump separate from any decision on the hot-import budget.
