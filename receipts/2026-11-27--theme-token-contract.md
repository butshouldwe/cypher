---
slice: theme-token-contract
pr: 21
repository: butshouldwe/cypher
created: 2026-11-27
files:
  - .github/workflows/quality.yml
  - packages/cypher/package.json
  - packages/cypher/scripts/check-theme-tokens.mjs
  - packages/cypher/scripts/check-theme-tokens.test.mjs
  - packages/cypher/scripts/emit-tokens.mjs
  - packages/cypher/scripts/lib/theme-token-map.mjs
  - packages/cypher/themes/schema.md
  - receipts/2026-11-27--theme-token-contract.md
  - receipts/evidence/theme-token-contract/controls.txt
supersedes: []
depends_on: []
gate_config:
  - .github/workflows/quality.yml
probes:
  - name: theme-token-controls
    run: node --test packages/cypher/scripts/check-theme-tokens.test.mjs
    transcript: receipts/evidence/theme-token-contract/controls.txt
---

## Interpretation

D20 records the existing shape of Cypher's 24 themes and adds a required check
without changing any token values. D11 remains the release gate. The baseline
is GitHub main at `c1f1a8613a0a0af7188a8726ed905b9ccdcd9cc1`.

## Decision

The structured Markdown table is both the human reference and the executable
contract. The validator compiles its path, presence and type cells directly;
there is no second schema to sync or pack. `$schema` stays `../schema.md`.
The checker and the CSS emitter share the source-to-custom-property map;
references are checked against source fields in the same theme, not stale
generated CSS. The workflow adds steps to the existing required job and does
not change its name or triggers.

The 24-file census found a sixth diagram color alias: export background, a
metadata field without its own emitted CSS property. All 24 themes use it.
The five diagram colors with emitted properties and the chart track also use
aliases in all 24. Fonts, shadows and textures are separately typed CSS values,
not extra standalone color slots. The scope includes these existing shapes,
not an expansion of the color notation.

## Invariants

- All source themes satisfy the checked-in contract without generation or a
  previous build. probe: `node packages/cypher/scripts/check-theme-tokens.mjs`
- Each invalid fixture is rejected with its exact file, field path and rule;
  restoring the fixture allows the same command to pass.
  probe: `node --test packages/cypher/scripts/check-theme-tokens.test.mjs`

## Verification

- `node --test packages/cypher/scripts/check-theme-tokens.test.mjs` passed
  nine tests including all six requested named red/restore controls.
- `pnpm -C packages/cypher check:theme-tokens` checked all 24 token files.
- `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check`,
  `pnpm typecheck`, `pnpm test`, and `pnpm -C packages/cypher size` all passed.
  The workspace test run reported 2,814 passing tests across four packages.
- `pnpm publish:check` passed publint and attw. The workflow's pinned public
  export checksum, `scripts/public-export.sh` and `scripts/public-export-check.sh`
  all passed; the theme check also passed against the filtered tree.
- `pnpm -C packages/cypher run generate:tokens` emitted all 24 themes. The
  generated token files and the 24 source `tokens.json` files are byte-identical
  to the base.
- `npm pack --dry-run --json` on independently built base and candidate:

  | Metric | Base | Candidate | Delta |
  | --- | ---: | ---: | ---: |
  | Files | 1,349 | 1,374 | +25 |
  | Compressed bytes | 1,382,677 | 1,415,706 | +33,029 |
  | Unpacked bytes | 4,269,336 | 4,459,057 | +189,721 |

  Build dependencies were present for both. The exact additions are the
  contract and 24 token files; no paths were removed. SHA-256 comparison of
  the packed paths common to both builds found only `package.json` changed.
- `pnpm run visual:check --base c1f1a8613a0a0af7188a8726ed905b9ccdcd9cc1`
  was empty on the unmodified base. On the candidate, the unmodified classifier
  treats the package manifest and scripts as preview inputs. It selected 57
  stories across 10 themes; the run exited 1 at
  `experimental-relax-booking--snapshot-stay-card` / `teaching` with
  `Story render or play failed`. A clean base checkout fed the same path set
  through the unmodified browser runner and reproduced the identical failure.
  All 64 PNG pairs written before the failure matched pixel for pixel.
  This is not a green full visual run. Raw logs, reports, and PNGs are in the
  local handoff evidence bundle, not in the source history.

## Accepted risks

This is a source token shape and reference-existence check, not a parser for
all CSS value semantics. It does not validate contrast or CSS grammar inside
composite shadows and backgrounds. `oklch()` remains outside this color contract.
The existing visual failure prevented comparison of the remaining captures.

## Confidence

The checker runs without dependencies and catches each named failure in the
actual CLI. No runtime exports or theme values were changed. The packed
runtime and generated tokens are byte-identical to the independently built base.

## Reviewer Guidance

Inspect the Markdown rows for coverage and the shared map for byte-preserving
emitter movement. Check the existing job still requires successful validation.
