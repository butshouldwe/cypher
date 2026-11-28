---
slice: theme-checker-composites
pr: 30
repository: butshouldwe/cypher
created: 2026-11-28
files:
  - packages/cypher/package.json
  - packages/cypher/scripts/check-theme-tokens.mjs
  - packages/cypher/scripts/check-theme-tokens.property.test.mjs
  - packages/cypher/scripts/check-theme-tokens.test.mjs
  - packages/cypher/scripts/lib/theme-css-values.mjs
  - packages/cypher/scripts/lib/theme-emitter-output.mjs
  - packages/cypher/themes/schema.md
  - pnpm-lock.yaml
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

Closes the follow-ups from Cypher #27 and #28: the checker must reject bad colors in shadows and texture images, and raw HTML table markup outside the Fields table. This slice was released after Steve's go; it excludes generator implementation and a decision to admit `oklch()`.

## Decision

`check-theme-tokens.mjs` matches `box-shadow` and `background-image` grammar only on the contract's shadow and texture image fields. It checks same-theme references in place so a reference can stand for a color, stop length, channel list, or shadow layer. Source fields are validated before grammar matching to avoid reporting the same bad token at every consumer. `shadow.color` is a comma-separated RGB channel list. The checker and `canonicalColor` share CSS component parsing and the numeric `rgba()` reader. Standalone color syntax is unchanged; emitters do not make a second pass over composites. Review found that the previous implementation admitted `rgb()`, `hsl()`, and `hsla()` in composites. The checker uses the existing function allowlist there too, so those functions and `oklch()` remain out of the contract.

Inspect Markdown HTML nodes outside the selected table with the HTML parser. Observe start and end tags before HTML tree construction can drop a contextless row or cell. Inline and fenced code, escaped text, comments, and quoted attribute contents are not table tags. `css-tree` 3.2.1 and `parse5` 8.0.1 were promoted from already resolved transitive dependencies to direct dev dependencies; only importer entries changed in the lockfile.

## Invariants

- The checker rejects mistyped or quoted colors in composite color positions and accepts lowercase `#rrggbb`, named colors (including `transparent` and `currentcolor`), `rgba()` (including comma-separated percentage alpha), and `color-mix()`, with `var(--cy-*)` where the field permits it. The existing emitters reject invalid input before changing output.
  probe: `node --test packages/cypher/scripts/check-theme-tokens.test.mjs`
- A raw HTML table or table row in prose, a list, or a footnote is rejected with a line diagnostic. Literal examples remain valid.
  probe: `node --test packages/cypher/scripts/check-theme-tokens.property.test.mjs`
- The committed themes pass the checker.
  probe: `pnpm -C packages/cypher check:theme-tokens`

## Verification

- The original gap controls ran with only tests overlaid on exact base `2718c4f6b2c8868cd693f5a177c523b778d512f9`: 3 passed, 28 failed as expected. For the contract-scope correction, the three review controls (space/slash `rgb()` and space-separated `hsl()` in shadows, and `hsl()` in a gradient) passed on that same base, failed by assertion on reviewed head `21142834c07bf036dbe2e8004245df081204c65c` because the checker returned success, and passed on implementation `f9d810fd6ad6a6d6a730c04b83220e4062fee4a9`. The `controls.txt` transcript was recorded with `probe-run.sh` and handed off with the control script. `node --test --test-reporter=tap packages/cypher/scripts/check-theme-tokens{,.property}.test.mjs` passed all 156 tests at the corrected implementation.
- The mutation replay independently removed the composite grammar, HTML tag detection, and RGB channel-list guard. The generated property test caught the first two and the channel-list regression caught the third, at seeds `14741`, `71`, and `20261128`. The clean property suite passed before and after each seed's replay.
- The corpus checker reported `Checked 24 theme token files against schema.md` before and after. All six emitters regenerated successfully; the Quality formatter and tracked/untracked diff checks found no output drift. The invalid-composite export test snapshots paths and file bytes after each of the six emitter invocations; none changed.
- The initial round passed the offline frozen install and the typecheck file-count guard (1599 files). No dependency declarations or lockfile entries changed in the contract-scope correction.
- On corrected implementation `f9d810fd6ad6a6d6a730c04b83220e4062fee4a9`, both release and changed-file lint suites, `pnpm lint`, `pnpm format:check`, `pnpm typecheck --concurrency=1`, `VITEST_MAX_WORKERS=2 pnpm test --concurrency=1`, `pnpm build --concurrency=1`, `pnpm -C packages/cypher size`, and `pnpm publish:check --concurrency=1` passed. The Cypher package reported 2411 tests across 167 files, including its axe audit.
- No UI source, theme values, or generated output changed. No screenshots, external CI, or publication are claimed here.

## Accepted risks

- The CSS matcher is tied to the locked grammar and is not a browser renderer. The contract does not promise acceptance of every CSS function. References in these composites are checked against their theme values, not a consumer override at runtime.
- In `packages/cypher/scripts/check-theme-tokens.test.mjs`, the earlier positive `rgb()`/`hsl()`/`hsla()` fixtures now assert rejection, and the malformed cases for those functions now assert the function-allowlist diagnostic rather than the CSS grammar diagnostic. The positive shadow still covers multiple layers and both numeric and percentage alpha in `rgba()`; the malformed `rgba()` gradient still exercises grammar rejection.
- Authoring syntax and the future generator are out of scope. The export gate was exercised against the existing emitters, not an unbuilt export path.

## Confidence

Both reported gaps fail at the checker before generation. The corpus and unchanged output give a compatibility check independent of the error fixtures. The forced gate removals show the tests depend on each new guard.

## Reviewer Guidance

Check the unchanged composite function allowlist against the base, that the CSS parser is used only in the named composite fields, and that syntax resolution leaves input bytes intact. Check that the HTML scanner sees nested HTML nodes before the renderer discards orphan tags. Confirm rejected inputs cause no writes in the export probe.

### Generator integration plan checkpoint

At J12, Steve and Wes must record the choice for the generated `tokens.json` boundary: normalize the generator output to lowercase hex (or numeric `rgba()` where allowed), or explicitly widen the contract. Whether to admit `rgb()`, `hsl()`/`hsla()`, or `oklch()` remains open; admitting `oklch()` also requires extending the shared parser used by `canonicalColor` and proving output-consumer parity. Neither option is selected here. At J13, call this checker against the complete candidate before making any change to the destination. Prove failure leaves both a new destination and an existing destination unchanged. Do not add a competing validator.
