---
slice: deps-refresh
pr: 42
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
  - receipts/evidence/deps-refresh/chromatic-boundaries.txt
  - receipts/evidence/deps-refresh/exporter-corpus.txt
  - receipts/evidence/deps-refresh/format.txt
  - receipts/evidence/deps-refresh/frozen.txt
  - receipts/evidence/deps-refresh/lint.txt
  - receipts/evidence/deps-refresh/publish.txt
  - receipts/evidence/deps-refresh/quickstart-tests.txt
  - receipts/evidence/deps-refresh/quickstart.txt
  - receipts/evidence/deps-refresh/size.txt
  - receipts/evidence/deps-refresh/storybook-react.txt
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
  - name: chromatic-boundaries
    run: python3 -B -m unittest scripts/test_chromatic_{gates,pr}.py
    transcript: receipts/evidence/deps-refresh/chromatic-boundaries.txt
  - name: size
    run: pnpm -C packages/cypher size
    transcript: receipts/evidence/deps-refresh/size.txt
  - name: publish
    run: pnpm publish:check
    transcript: receipts/evidence/deps-refresh/publish.txt
  - name: storybook
    run: pnpm -C apps/docs build
    transcript: receipts/evidence/deps-refresh/storybook.txt
  - name: storybook-react
    run: /usr/bin/grep -c \^\ \ \'@storybook/react@.\*\( pnpm-lock.yaml
    transcript: receipts/evidence/deps-refresh/storybook-react.txt
  - name: quickstart-tests
    run: node --test packages/cypher/scripts/readme-quickstart.test.mjs
    transcript: receipts/evidence/deps-refresh/quickstart-tests.txt
  - name: quickstart
    run: node apps/docs/src/check-readme-quickstart.mjs ../round3/quickstart-images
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

Repository: `butshouldwe/cypher`. The maintainer limits this pre-release refresh to
minor and patch updates, with 0.x minor bumps treated as breaking. The base
is `cad9b77fed5d470af7d037df91752027ba1186ed`. The refresh stays local for
publication and review. The limit applies to direct dependencies; required
transitive major moves are recorded below.

## Decision

Updates the workspace set in one lockfile resolution using the existing
pnpm pin, release-age policy and range prefixes. Takes Storybook 11.0.1 GA
across its coupled add-ons and apps; leaves the isolated visual runner fixed
so the comparison uses one browser toolchain. Existing React peer ranges and
the TypeScript 7 CLI and TypeScript 6 AST aliases remain unchanged.
Docs declares `@types/react-dom` at `^19.3.0` to match Cypher and resolve
one `@storybook/react` peer snapshot rather than two.
Keeps Chromatic at 18.15.3 to match the PR publisher and its baseline script.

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

## Transitive major moves

Base and head show the versions on the named dependency path. Other paths
can retain earlier versions. The ranges are from upstream package manifests;
the workspace adds no overrides for these moves.

| Package | Base | Head | Required by | Registry range |
| --- | --- | --- | --- | --- |
| `scheduler` | 0.27.0 | 0.28.0 | `react-dom` 19.3.1 | `^0.28.0` |
| `magic-string` | 0.30.21 | 1.4.5 | `@tailwindcss/node` 4.3.5 | `^1.1.0` |
| `@oxc-project/types` | 0.142.0 | 0.160.0 | `rolldown` 1.3.4 | `=0.160.0` |

Vite 8.4.1 requires Rolldown `~1.3.4`; Vite 8.2.0 used Rolldown 1.2.1.

## Skipped compatible updates

| Package | Current | Tried | Why it was dropped | Follow-up |
| --- | --- | --- | --- | --- |
| `@base-ui/react` | 1.6.0 | 1.9.0 | Palette over cap by 260 B | Base UI 1.9 PR |
| `oxlint` | 1.94.0 | 1.96.0 | Effect rejects binding | Shared lint-preset refresh |
| `oxlint-tsgolint` | 7.0.2007 | 7.0.2009 | Binary mismatch | Shared lint-preset refresh |
| `ultracite` | 8.0.1 | 8.3.2 | Peer mismatches | Shared lint-preset refresh |
| `chromatic` | 18.15.3 | 18.15.6 | Internal dist pinned | Chromatic CLI and action PR |

With Base UI 1.9 and old Tailwind Merge, `CommandPalette` still hit 64.57 kB
against 64.31 kB. Reverting Base UI and restoring Tailwind Merge 3.7.3 gave
62.44 kB. Both exact Base UI pins stay aligned to avoid two copies. The
Ultracite candidate wants newer Oxlint and Oxfmt; the shared preset pins
Ultracite 8.0.1. The Base UI 1.9 PR waits for a size-cap decision. The lint
trio waits for the next shared lint-preset release before its refresh PR.
The baseline script pins the CLI's internal dist file. The Chromatic CLI
and action PR must also remove that internal-path pin.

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
| `vitest`, `@vitest/browser-playwright` | 4.1.10 | 5.1.2 | [Removals][vitest] | Vitest 5 |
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

Tested implementation: `01b6171619c3f5bc2def209a5ba392a9a38fe4fb`.
Only this receipt and its probe transcripts follow that revision.
- `pnpm install --frozen-lockfile`; lint, format and typecheck all pass.
- `pnpm test` passes all 2,943 tests across 212 files, including token a11y.
- `scripts/test_chromatic_gates.py` and `scripts/test_chromatic_pr.py` pass
  all 10 tests with 18.15.3. With 18.15.6, the publisher boundary test failed
  opening the pinned internal file (`ENOENT`).
- `pnpm -C packages/cypher size` passes without moving any budget.
- `pnpm publish:check` passes publint and ATTW on all published packages.
- `pnpm -C apps/docs build` builds Storybook 11.0.1.
- `pnpm-lock.yaml` contains one `@storybook/react` peer snapshot, down from
  two at `06ca2fb2`. Docs and Cypher resolve to the same installed directory.
- `scripts/test_shared_corpus.py` passes against the synced export tool.
- `node apps/docs/src/check-readme-quickstart.mjs` passes from the packed
  tarball at 390 and 1280 CSS px, including keyboard focus in Core; quickstart
  regression tests also pass.
- `pnpm visual:check` compared rendered head `2d602a1a` with cached base
  renders from the same Chromium build: 570 comparisons across 57 eligible
  stories and 10 themes. Receipt text alone changed since that render.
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
