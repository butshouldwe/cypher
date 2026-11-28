---
slice: theme-emitter-hardening
pr: 28
repository: butshouldwe/cypher
created: 2026-11-28
files:
  - .github/workflows/quality.yml
  - packages/cypher/DESIGN.md
  - packages/cypher/scripts/check-theme-tokens.mjs
  - packages/cypher/scripts/check-theme-tokens.test.mjs
  - packages/cypher/scripts/emit-dashboard-themes.mjs
  - packages/cypher/scripts/emit-design-md.mjs
  - packages/cypher/scripts/emit-editor-themes.mjs
  - packages/cypher/scripts/emit-favicons.mjs
  - packages/cypher/scripts/emit-hermes-skins.mjs
  - packages/cypher/scripts/emit-tokens.mjs
  - packages/cypher/scripts/lib/theme-emitter-output.mjs
  - packages/cypher/src/tokens/themes.gen.css
  - packages/cypher/src/tokens/tokens.gen.ts
  - packages/cypher/themes/EDITOR-THEMES.md
  - packages/cypher/themes/dashboard/architect.yaml
  - packages/cypher/themes/dashboard/core.yaml
  - packages/cypher/themes/dashboard/cypher.yaml
  - packages/cypher/themes/dashboard/hermes.yaml
  - packages/cypher/themes/dashboard/teaching.yaml
  - packages/cypher/themes/hermes/teaching.yaml
  - packages/cypher/themes/vscode/architect.json
  - packages/cypher/themes/vscode/core.json
  - packages/cypher/themes/vscode/cypher.json
  - packages/cypher/themes/vscode/hermes.json
  - packages/cypher/themes/vscode/teaching.json
  - packages/cypher/themes/webui/teaching.css
  - receipts/2026-11-28--theme-emitter-hardening.md
  - receipts/evidence/theme-emitter-hardening/controls.txt
depends_on: []
supersedes: []
gate_config:
  - .github/workflows/quality.yml
probes:
  - name: emitter-controls
    run: node --test --test-reporter=tap packages/cypher/scripts/check-theme-tokens.test.mjs
    transcript: receipts/evidence/theme-emitter-hardening/controls.txt
---

## Interpretation

Fix four theme export defects and make regeneration a blocking part of the existing Quality job. Do not change source tokens, contract rules, or dependencies. Regenerate the previously stale output in a separate first commit.

## Decision

The emitters call the existing theme checker before rendering, then reject invalid output markers before writing a file. They reuse CSS tokenization for accepted RGBA spellings. VS Code whitespace keeps alpha as hex. Dashboard HSL and Rich colors composite over the source canvas. CSS fields that retain transparency use canonical `rgba(R, G, B, A)` rather than token spelling. Both YAML emitters share a scalar encoder that escapes control characters and Unicode line separators before writing. The dashboard block scalar interpolates only normalized colors and fixed CSS. The parity test uses the YAML parser already locked through the build tool.

Keep fractional channels through compositing, and round only for the target representation. Dashboard HSL is calculated directly from the blended channels, not from a rounded intermediate hex value. Treat normalized channel spreads at or below `Number.EPSILON` as achromatic. Calculate saturation from the channel extrema to avoid cancellation near black and white, and require finite hue, saturation, and lightness before serialization. The emitter input gate is the existing contract checker; standalone color parsing is unchanged. The recursive composite preflight was removed because it rejected valid CSS and prose.

## Invariants

- The checker and all six emitters agree on the theme corpus and accepted mutants. Every emitted YAML and JSON file parses; no generated output contains an invalid marker.
  probe: `node --test packages/cypher/scripts/check-theme-tokens.test.mjs`
- Each emitter runs the contract checker before emission. The output writer rejects `NaN`, `Infinity`, `-Infinity`, `undefined`, and `[object` before writing the affected file.
- The Quality step regenerates all six output families, formats them, and rejects tracked or untracked drift.

## Verification

The focused regression controls were run against the original emitters at `3264d2f5be2abf75e1d6717223d58c1310fbb20b`, with only the tests overlaid. The control run exited 1 (14 failures); the first corrected checker/parity suite passed 89 tests.

| Regression | Old output | Corrected assertion |
| --- | --- | --- |
| Dashboard border | `0 NaN% NaN%` | 50% white over black gives `0 0% 50%` |
| VS Code whitespace | raw `RGBA(28, /* ink */ 26, 21, 4.5e-2)` | `#1c1a150b` |
| Dashboard physics | `YAMLParseError` for `Signal "room"` | exact round trip to `Signal "room" — dark.` |
| Rich line color | raw `rgba(21, 24, 30, 0.4)` in both mutants | four opaque roles, `#a1a3a5` over the core fixture canvas and `#080a0c` over the teaching fixture canvas |
| Invalid output guards | six emitters returned 0 for invalid ink; three bad text markers were written | six emitters return 1 before emission for invalid ink; marker cases return 1 without writing the invalid file |

On the first review head (`e7b64543621c87ebea59e75bfb580938985b8d2d`), the five new named controls exited 1. The first corrected suite passed 95 tests, including all five controls and the scalar round-trip test.

| Review control | Red at the review head | Restored behavior |
| --- | --- | --- |
| Escaped color function | `BAD_DQ_ESCAPE` | canonical border in YAML, CSS and TypeScript |
| Multiline color arguments | `MISSING_CHAR` | canonical border without raw newlines |
| Quoted CSS comment | `UNEXPECTED_TOKEN` | canonical border without the comment |
| Literal DEL | printable-stream assertion fails | preserved in label and description, escaped on disk |
| Literal NEL | printable-stream assertion fails | preserved in label and description, escaped on disk |

An independent PyYAML 6.0.3 check found identical parsed values in all ten generated YAML documents before and after this review round. It also round-tripped all 73 scalar probes exactly, covering the C0 and C1 controls, DEL, NEL, line/paragraph separators, BOM, punctuation and a supplementary code point. No token values, schema rules, package manifests, or lockfile bytes changed.

The three retained fractional-channel controls fail with the tests overlaid on `f0c1895acb9d38bc3bac3ba9033d737049944c68` and pass with the fix.

| Review control | Red at the review head | Restored behavior |
| --- | --- | --- |
| Fractional dashboard border | 50% gray `247.3` over black gives `0 0% 49%` | `0 0% 48%` from the unrounded blend `123.65` |
| Fractional Rich color | 50% gray `252.6` over black gives `#7f7f7f` | `#7e7e7e` from the unrounded blend `126.3` |
| Fractional runtime colors | `252.6` lost during serialization | Both runtime CSS and TypeScript preserve `252.6` |

The review's `252.6` gray is a discriminating Rich fixture, not a dashboard fixture: its HSL lightness is about 49.5294%, which rounds to 50%. The `247.3` fixture distinguishes direct HSL rounding from RGB byte quantization before or after compositing.

An independent replay parsed all ten YAML documents with PyYAML 6.0.3 and compared them with the prior head. Only the three listed `--border` values changed. Python's `colorsys.rgb_to_hls` agreed with all three new triplets using independently blended source colors.

With the current tests overlaid on an export of `068f962d47187d7b1cb40a4b51d352296dad1924`, all six named final-round controls failed by assertion. All six passed on the corrected emitters. The recorded `emitter-controls` probe passes 104 tests, including parsed YAML/JSON parity and all six emitters against all 24 source themes.

| Final-round control | Reviewed head | Corrected behavior |
| --- | --- | --- |
| Near-black border | `240 Infinity% 0%` | `0 0% 0%` |
| Near-white border | `60 Infinity% 100%` | `0 0% 100%` |
| Injected `Infinity` and `-Infinity` | Both exited 0 and wrote the affected file | Both exit 1 and leave the affected file unwritten |
| Percentage alpha in `shadow.card` | All six emitters exited 1 | All six exit 0 |
| Prose note mentioning `rgba()` | All six emitters exited 1 | All six exit 0 |

The Quality step body was also replayed in a disposable Git fixture with the pinned formatter binary. A committed `#ff0000ff` in the core whitespace slot returned 1 with the regenerated diff; restoring the expected commit returned 0. An untracked JSON output returned 1 and named the file.

A first full-suite pass found that the favicon tests import the emitter under Vitest. Resolving the checker CLI's default path during import broke that suite. Moving path resolution behind the CLI entry guard restored all four favicon tests; `node packages/cypher/scripts/check-theme-tokens.mjs` still checked 24 theme files.

The local gate replay runs `pnpm install --frozen-lockfile --offline`, `pnpm lint` with the pinned base, `pnpm format:check`, `pnpm -C packages/cypher check:theme-tokens`, the parity probe above, the exact Quality regeneration step, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm -C packages/cypher size`, and `pnpm publish:check`.

### Generated lines, relative to `packages/cypher/`

| File | Field and value change |
| --- | --- |
| `DESIGN.md:53` | Component surface theme count: 21 → 5 |
| `themes/dashboard/architect.yaml:98` | `--border`: `0 NaN% NaN%` → `220 6% 21%` |
| `themes/dashboard/cypher.yaml:98` | `--border`: `0 NaN% NaN%` → `240 1% 21%` |
| `themes/dashboard/hermes.yaml:98` | `--border`: `0 NaN% NaN%` → `240 6% 21%` |
| `themes/hermes/teaching.yaml:8` | `banner_accent`: `#ddeee5` → `#e6f3ec` |
| `themes/vscode/architect.json:11` | whitespace: `rgba(233, 231, 222, 0.055)` → `#e9e7de0e` |
| `themes/vscode/core.json:11` | whitespace: `rgba(28, 26, 21, 0.045)` → `#1c1a150b` |
| `themes/vscode/cypher.json:11` | whitespace: `rgba(240, 239, 232, 0.045)` → `#f0efe80b` |
| `themes/vscode/hermes.json:11` | whitespace: `rgba(239, 234, 221, 0.05)` → `#efeadd0d` |
| `themes/vscode/teaching.json:7,9,11,36` | line number `#6f7066` → `#6c6d64`; selection `#ddeee5` → `#e6f3ec`; whitespace `rgba(32, 33, 28, 0.05)` → `#20211c0d`; comment `#6f7066` → `#686960` |
| `themes/webui/teaching.css:10` | `--text-faint`: `#6f7066` → `#6c6d64` |

### Generated lines in the review round

Relative to `packages/cypher/`, compared with the first review head. The 42 runtime replacements match the approved diff and are numerically identical when parsed as decimal RGBA channels. The ten YAML changes are quoting only; parsing recovers the previous text.

| File | Changed lines and reason |
| --- | --- |
| `src/tokens/themes.gen.css` | 160–161, 297–298, 845–846, 982–983, 1012, 1119–1120, 1256–1257, 1393–1394, 1941–1942, 2215–2216, 3037–3038: canonical spelling, no value change |
| `src/tokens/tokens.gen.ts` | 233–234, 474–475, 1432–1433, 1673–1674, 1706, 1914–1915, 2155–2156, 2389–2390, 3353–3354, 3835–3836, 5281–5282: canonical spelling, no value change |
| `themes/dashboard/architect.yaml` | 1–2: quote `name` and `label` through the common scalar writer |
| `themes/dashboard/core.yaml` | 1–2: quote `name` and `label` through the common scalar writer |
| `themes/dashboard/cypher.yaml` | 1–2: quote `name` and `label` through the common scalar writer |
| `themes/dashboard/hermes.yaml` | 1–2: quote `name` and `label` through the common scalar writer |
| `themes/dashboard/teaching.yaml` | 1–2: quote `name` and `label` through the common scalar writer |

### Generated lines in the second review round

Compared with `f0c1895a`, the only generated delta is `--border` in three dashboard files. The 42 prior runtime spelling changes did not change again.

| File | HSL triplet before → after |
| --- | --- |
| `themes/dashboard/architect.yaml:98` | `220 6% 21%` → `218 6% 21%` |
| `themes/dashboard/cypher.yaml:98` | `240 1% 21%` → `247 1% 21%` |
| `themes/dashboard/hermes.yaml:98` | `240 6% 21%` → `239 7% 21%` |

### Generated lines in the final review round

None. All six emitters and the repository formatter leave generated outputs byte-identical to `068f962d47187d7b1cb40a4b51d352296dad1924`, including the three dashboard borders and the 42 canonical RGBA lines.

## Accepted risks

- `packages/cypher/scripts/check-theme-tokens.test.mjs` removes the assertion that pinned three known dashboard failures. The replacement rejects the marker everywhere and separately checks the dashboard triplet value. No failure is allowlisted.
- The YAML parity probe uses the build tool's locked `yaml` dependency. If that dependency disappears in a tool upgrade, the parity suite fails at import instead of skipping parsing.
- `packages/cypher/scripts/check-theme-tokens.test.mjs` removes three composite-preflight rejection tests. The emitter is no longer responsible for nested color syntax; the replacement acceptance cases protect a valid percentage-alpha shadow and prose mentioning `rgba()`. The checker and standalone-color rejection coverage remain in place.
- Known contract gap: disposable copies of `caab84e42d0822426c36595779fb032ea48062dc` (`main`) and the candidate both passed the checker and runtime emitter with the shadow `0 1px 2px charteuse`, which reached generated CSS. Composite-color validation belongs in a separate checker follow-up.
- Native dashboard, VS Code, and terminal rendering were not exercised. The tests cover output bytes, YAML/JSON parsing, and the required color formats, not client screenshots.

## Confidence

The regressions distinguish the old and corrected generators. The hosted Quality status remains unverified until the branch is published and CI runs.

## Reviewer Guidance

Check the distinction between CSS fields that retain transparency and opaque target fields, the per-theme canvas used in the blend, and the generated paths covered by Quality. The first commit contains only previously stale generated output. The original fix adds the gate, the first review round normalizes color spelling and hardens YAML scalar output, and the second delays rounding. The final round preserves that precision, removes the overbroad nested color preflight, and guards finite HSL and generated text.