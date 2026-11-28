---
slice: theme-checker-composites
pr: 30
repository: butshouldwe/cypher
created: 2026-11-28
files:
  - packages/cypher/scripts/check-theme-tokens.mjs
  - packages/cypher/scripts/check-theme-tokens.property.test.mjs
  - packages/cypher/scripts/check-theme-tokens.test.mjs
  - packages/cypher/scripts/lib/theme-composites.mjs
  - packages/cypher/scripts/lib/theme-css-values.mjs
  - packages/cypher/scripts/lib/theme-emitter-output.mjs
  - packages/cypher/themes/schema.md
  - receipts/2026-11-28--theme-checker-composites.md
  - receipts/evidence/theme-checker-composites/controls.txt
depends_on:
  - receipts/2026-11-28--theme-contract-footnotes.md
  - receipts/2026-11-28--theme-emitter-hardening.md
supersedes: []
gate_config: []
probes:
  - name: composite-controls
    run: node --test --test-reporter=tap packages/cypher/scripts/check-theme-tokens.test.mjs
    transcript: receipts/evidence/theme-checker-composites/controls.txt
---

## Interpretation

Cypher #27 and #28 left two gaps: invalid colors could reach generated shadow and gradient CSS, and raw HTML tables could evade the Markdown contract. The checker must reject both without changing authored tokens, rendering, or export output. The generator and any broader color format are outside this change.

## Decision

The checker uses a closed, token-based parser for shadow layers and `texture.image`. It does not ask a full CSS grammar to decide which functions or keywords belong in a theme. It checks the written spelling, then validates each color, shadow length, gradient prelude, stop and hint in position. Same-theme substitutions stream tokens without changing the source; the same restrictions apply to substituted components. Layer lists are parsed in one pass, and nested mixes use explicit parser frames. Comma-separated `rgba()` uses the same numeric reader as standalone colors; percentage alpha and homogeneous percentage RGB channels remain available in composites. `shadow.color` remains a channel list. No emitter adds a second validator.

Reject every Markdown `html` node, including inside the Fields table, at the first line of the node. Code examples are not HTML nodes. The checks no longer need `css-tree` or `parse5` as direct development dependencies. The lockfile delta against the preceding revision only removes their importer entries; both remain transitive, and no package was added.

## Invariants

- Invalid composites fail at the shared checker before any emitter writes output.
  probe: `node --test packages/cypher/scripts/check-theme-tokens.test.mjs`
- The schema rejects raw HTML with a line diagnostic and still distinguishes literal Markdown examples from markup.
  probe: `node --test packages/cypher/scripts/check-theme-tokens.property.test.mjs`
- The committed themes pass the checker.
  probe: `pnpm -C packages/cypher check:theme-tokens`

## Verification

- Exact base `2718c4f6b2c8868cd693f5a177c523b778d512f9` passed an escaped unit that the closed checker rejects. The initial gap replay against that base, with tests overlaid, gave 3 passes and 28 failures. Against `e43d27179c6d09c2583cfcc66201036e08bc3718`, the new focused selection (`--test-name-pattern='^closed '`) gave 13 passes and 26 failures: 25 assertions and one timeout in the deeply nested mix case. The failures include the raw HTML wrappers, incomplete blockquote tags, SVG CDATA, math in alpha, zero mix weight, vendor color and 70-layer shadow. The new test for a dimension RGB channel was already green on that revision.
- `controls.txt` is the fresh `probe-run.sh` capture: 194 tests passed, none failed, skipped, or cancelled. It includes the existing six-emitter no-write assertion, the 70-layer shadow and the 10,000-level nested mix.
- In disposable snapshots, three seeded property runs (`14741`, `71`, `20261128`) each caught the removed composite check, the removed HTML guard, and the widened named-color rule. Focused controls caught independent removals of the RGB triplet, RGBA arguments, mix-weight, nonnegative blur, and linear and radial axis guards. Clean tests ran green before and after.
- The corpus checker accepted 24 themes before and after; no corpus values were rejected or rewritten. All six emitters regenerated successfully; formatting and the generated-output check found no difference in the 48 output paths. No token input changed.
- At implementation `e1ef998ae0af6560563baca02e70a80406da1afc`, the offline frozen install, release/lint regression suites, `pnpm lint`, `pnpm format:check`, `pnpm typecheck --concurrency=1`, `VITEST_MAX_WORKERS=2 pnpm test --concurrency=1`, `pnpm build --concurrency=1`, `pnpm -C packages/cypher size`, and `pnpm publish:check --concurrency=1` passed. The Cypher build-time typecheck resolved 1,599 files and the package suite passed 2,411 tests across 167 files. No visual result or remote CI run is claimed.

## Accepted risks

- The closed contract deliberately rejects spellings the base did not rule out: CSS escapes, comments, math functions, vendor keywords, uppercase, omitted or leading shadow colors, and raw HTML. It is not a browser CSS parser. References are checked against the current theme, not a consumer's runtime overrides.
- In `packages/cypher/scripts/check-theme-tokens.property.test.mjs`, the color-first shadow branch now puts the color after its lengths, the comment padding branch now uses an ordinary double space, and the HTML verdict expects the full raw-HTML diagnostic. Generated invalid colors and HTML, Markdown contexts, tag casing, line endings and seeded whitespace cases are still exercised.
- In `packages/cypher/scripts/check-theme-tokens.test.mjs`, the former permissive shadow and gradient fixture now uses lowercase unescaped colors in the required order, with separate rejection tests for the previous spellings and placements. HTML comments and attributes moved into the literal code fixture and are also tested as rejected markup. Diagnostics identify the start of an HTML node, not a table tag nested inside it. The editor whitespace test isolates its standalone `RGBA()` fixture from gradient substitution and retains the same emitted hex assertion.
- The existing emitters were exercised, not the future generator export.

## Confidence

Both gap reproductions fail before generation. Corpus compatibility, unchanged generated bytes, and no-write controls exercise the checker independently of the diagnostic text.

## Reviewer Guidance

Check that token substitution never rewrites the authored input, that the closed parser consumes all tokens in each value, and that the HTML walk reaches cells inside the selected Fields table without treating code literals as markup.

### Generator integration

Record the accepted color form at the generated `tokens.json` boundary before integration: normalize to lowercase hex or numeric `rgba()` where fields permit it, or widen the contract explicitly. `rgb()`, `hsl()`/`hsla()`, and `oklch()` are not admitted here. Admitting `oklch()` would also require updating the shared standalone reader used by `canonicalColor` and testing its output consumers. The export must run this checker against the complete candidate before changing the destination. Verify that failure leaves both a missing destination and an existing destination unchanged.
