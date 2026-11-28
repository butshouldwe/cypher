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
  - packages/cypher/scripts/lib/theme-css-values.mjs
  - packages/cypher/scripts/lib/theme-token-map.mjs
  - packages/cypher/themes/schema.md
  - pnpm-lock.yaml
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

Review round 1 consolidates the two tables into one contiguous Fields table.
The reader checks the header and divider, validates every candidate row, and
reports table-shaped lines outside the table by line number. The seven
reference-capable color rows move beside their sibling fields without edits.
Every `var(` opening is checked for a complete, fallback-free `--cy-*` call
before whole and embedded uses take their distinct paths. The same-theme
target and slot checks still apply. None of today's theme values uses a fallback.

Review round 2 checks every decoded JSON string in a theme before classifying
references. It rejects backslashes and both CSS comment delimiters in prose,
nested objects and array elements as well as CSS-valued slots. The diagnostic
names the file, path and rule. The checker does not remove comments or decode
CSS escapes: rejecting all three literal sequences keeps the reference rules
applicable without interpreting additional CSS syntax.

Review round 3 replaces both source classifiers with pinned parsers. GFM
provides actual rows and cells, so a missing cell cannot disappear into
unvalidated prose. The CSS classifier walks tokenized component values,
rejects parser errors and anything outside the measured syntax, and resolves
decoded references against the same-theme map. Comments are trivia in CSS
slots, but a comment cannot turn a whole alias into an embedded one. Non-CSS
strings retain the round 2 marker check. Literal hex remains unwrapped so
existing emitters can read the raw string.

## Invariants

- All source themes satisfy the checked-in contract without generation or a
  previous build. probe: `node packages/cypher/scripts/check-theme-tokens.mjs`
- Each invalid fixture is rejected with its exact file, field path and rule;
  restoring the fixture allows the same command to pass.
  probe: `node --test packages/cypher/scripts/check-theme-tokens.test.mjs`

## Verification

### Initial implementation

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

### Review round 1

- The 12 new tests failed against the reviewed `c84f15f4f69541f69b2155604f3153002b53701c`
  in a disposable archive because the checker returned 0 instead of 1.
  All 21 tests passed with the fix. Every negative control asserted the
  exact diagnostic and rechecked the restored inputs. See
  [controls.txt](evidence/theme-token-contract/controls.txt).
- The old and new checkers both accepted all 24 source themes. The checker
  still reads exactly the same 189 field rows, byte for byte when compared
  without regard to order. `generate:tokens` emitted all 24 themes; `git diff`
  against the reviewed head found no changes in the generated or source tokens.
- The frozen install, lint, format check, typecheck, workspace tests, size,
  publish check, build, theme-token check, npm release regression tests and
  filtered public-tree check all exited 0 for the implementation at
  `8c6f071d5813d1fd77cb6cd9e8d1057202a9fdd0`. The typecheck resolved 1,591 files.
- A fresh `npm pack --dry-run --json` still lists 1,374 files (+25 vs. main),
  with 1,415,766 compressed bytes (+60 vs. the initial candidate, +33,089 vs.
  main) and 4,459,071 unpacked bytes (+14 vs. the initial candidate, +189,735
  vs. main).
- Re-running `pnpm run visual:check --base c1f1a8613a0a0af7188a8726ed905b9ccdcd9cc1`
  at the implementation commit reached the same Teaching Stay Card render
  failure and exited 1. Comparing the 64 completed captures against the
  clean-main captures from the initial round found zero differing pixels.
  Full visual verification remains incomplete. Raw gate logs and captures
  are in the round 1 handoff bundle.

### Review round 2

- Enumerating decoded JSON string leaves across `themes/*/tokens.json` found
  3,668 strings in 24 files and zero instances of the three banned sequences.
  Both checkers accepted all 24 files. Generation left the tree unchanged.
- Against the reviewed `cb15ed33a789da0ff9ad80a0f6ea5a270c7bbd27` checker,
  the nine new controls failed because it accepted their fixtures. All 30
  tests passed with the fix; the invalid cases assert the exact diagnostic
  before restoring and checking the original file. See
  [controls.txt](evidence/theme-token-contract/controls.txt).
- A separate probe inserted each prohibited sequence at every position in a
  representative prose string and checked that the marker diagnostic takes
  precedence over an invalid reference. All 22 generated fixtures were
  rejected by name and passed after restoration.
- Frozen install, lint, formatting, types, workspace tests, size,
  publish check, build, token generation, the contract check, and the npm
  release regression tests exited 0. The pack dry run listed 1,374 files
  (+25 vs. main), 1,415,965 compressed bytes (+33,288 vs. main, +199 vs.
  round 1), and 4,459,455 unpacked bytes (+190,119 vs. main, +384 vs. round 1).
- At `f1e0bee4d8b1510a881b8ea525639c2b90925950`, the visual command against the
  same base exited 1 at `experimental-relax-booking--snapshot-stay-card` /
  `teaching`, the render failure previously reproduced on clean main. All
  64 completed pairs against the clean-main captures were pixel-identical.
  The round 2 handoff bundle contains the report, captures and gate logs.

### Review round 3

- Exact baseline `5ec9f5c3b7f3fc6b1b344ad262e8f9b375b48437` checked all 24
  themes and passed the previous 30 controls. The first test-only round 3
  run against that checker failed eight cases. The candidate at
  `752901e4ae8a8561958493154bb181866e409f35` checked the same 24 unchanged
  files and passed all 46 controls. Each negative fixture asserts the exact
  diagnostic and reruns the checker after restoration. See
  [controls.txt](evidence/theme-token-contract/controls.txt).
- The CSS census parsed the Fields table and tokenized 3,000 values in its
  121 CSS-valued paths across 24 themes. `schema.md` records all nine function
  names and nine non-trivia token types with their occurrence counts. The
  pinned tokenizer does not treat NBSP as CSS whitespace: in the reported
  fixture it emits a delimiter, so `var()` does not have one ident argument.
- The 360 constructed reference cases passed. A scratch mutation run made
  ten controls fail: nine mutated checkers accepted a bad fixture, and the
  function-name mutant lost its expected `env()` diagnostic even though the
  narrower color grammar still rejected the fixture.
- At the implementation revision, frozen install, lint, format check,
  typecheck, workspace tests, build, size, `publish:check`, the theme check,
  the pinned public-export check, and 33 npm release controls exited 0.
  `generate:tokens` left no diff. The lockfile is byte-identical outside the
  `packages/cypher` importer. The install needed no new package resolution.
- `npm pack --dry-run --json ./packages/cypher` listed 1,374 files
  (+25 vs. main, unchanged vs. round 2), 1,416,719 compressed bytes
  (+34,042 vs. main, +754 vs. round 2), and 4,461,226 unpacked bytes
  (+191,890 vs. main, +1,771 vs. round 2).
- The visual classifier still selects a non-empty scope because the manifest,
  lockfile, and checker scripts are conservatively treated as render inputs.
  No source theme or generated token changed. Once port 6106 was free,
  `pnpm run visual:check --base c1f1a8613a0a0af7188a8726ed905b9ccdcd9cc1`
  at `cb1b6243c4fde591443645ad4abb2265554169de` selected 57 stories across
  10 themes and exited 1 at the same Teaching Stay Card render failure.
  All 64 new PNGs were byte-identical to the corresponding clean-base PNGs
  kept from the initial implementation. The handoff bundle contains the new
  screenshots and report; the complete visual comparison remains incomplete.

## Accepted risks

This is a source token shape and reference-existence check, not a full CSS
property or contrast validator. The Markdown contract intentionally consumes
one Fields table. Earlier tests now expect syntax, slot, or target diagnostics
where the CSS parser supersedes the raw marker ban; the fixtures still fail.
`oklch()` remains outside this color contract.
The known render failure still prevents a full visual comparison. The
completed captures matched the clean-base controls.

## Confidence

The checker uses five exact, already-resolved development dependencies and
catches each named failure in the actual CLI. No runtime exports or theme
values changed. Token generation left the tree unchanged.

## Reviewer Guidance

Inspect the Markdown rows for coverage and the shared map for byte-preserving
emitter movement. Check the existing job still requires successful validation.
For round 1, check that an unquoted or indented row cannot be skipped, that a
second table is rejected, and that an invalid `var()` call cannot reach the
whole-or-embedded slot check as a valid reference.
For round 2, confirm the scan sees decoded strings before reference
classification, including prose and array elements, and that the corpus check
shows no existing value needs to change.
For round 3, check GFM row arity and block boundaries, the closed CSS syntax
allowlists, and same-theme resolution of decoded identifiers.
