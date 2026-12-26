---
slice: control-typography
branch: feat/control-typography
pr: 0
repository: butshouldwe/cypher
created: '2026-12-26'
kind: feature
files:
  - .changeset/control-typography.md
  - packages/cypher/scripts/check-theme-tokens.mjs
  - packages/cypher/scripts/check-theme-tokens.test.mjs
  - packages/cypher/scripts/emit-tokens.mjs
  - packages/cypher/scripts/lib/theme-css-values.mjs
  - packages/cypher/scripts/lib/theme-token-map.mjs
  - packages/cypher/src/components/control-typography.stories.tsx
  - packages/cypher/src/components/ui/badge.variants.ts
  - packages/cypher/src/components/ui/button.variants.ts
  - packages/cypher/src/components/ui/label.variants.ts
  - packages/cypher/src/components/ui/toggle-group.variants.ts
  - packages/cypher/src/tokens/themes.gen.css
  - packages/cypher/surface-facts.json
  - packages/cypher/themes/schema.md
  - receipts/2026-12-26--control-typography.md
  - receipts/evidence/control-typography/tokens.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: tokens
    run: 'set -o pipefail; cd packages/cypher && node --test --test-reporter=tap --test-name-pattern="control typography" scripts/check-theme-tokens.test.mjs | grep -E "^(ok|not ok|# (tests|pass|fail))"'
    transcript: receipts/evidence/control-typography/tokens.txt
---

## Interpretation

A theme could change its fonts, but Button, Badge, ToggleGroup and Label kept
their own mono family, weight, letter spacing and case. Give themes an opt-in
for those four controls. Shipped themes must look the same.

## Decision

Add an optional `typography.control` group with `family`, `weight`,
`weightPressed`, `tracking` and `case`. Each control reads the matching
`--cy-control-*` property and falls back to its own value. Size and line
height stay with each control.

Every theme block writes all five properties. A field the theme leaves out is
written as `initial`, because custom properties inherit: without the reset, a
default theme nested inside an opted-in one would take the outer theme's type.
This adds five lines to each of the 24 theme blocks.

The checker rejects bad values. An invalid value inside `var()` does not use
the fallback, so the browser would drop the declaration without a warning.

## Invariants

- A theme can set the five fields, an omitted field resets to `initial` in
  every theme block, and the checker rejects the nine listed bad values.
  probe: `set -o pipefail; cd packages/cypher && node --test --test-reporter=tap --test-name-pattern="control typography" scripts/check-theme-tokens.test.mjs | grep -E "^(ok|not ok|# (tests|pass|fail))"`

## Verification

- `packages/cypher/scripts/check-theme-tokens.test.mjs`: before the reset and
  the family and tracking checks were written, the reset, tracking and family
  tests failed. All 258 tests in the file now pass.
- `packages/cypher/src/components/control-typography.stories.tsx`: two stories
  compare the computed type of each control in Chromium, including a default
  theme nested in an opted-in one. Before the reset, the nested controls
  computed the outer theme's font. Both pass, with no axe violations.
- `docs/VISUAL-CHECK.md`: the local check, run against `245c4b09`, compared 570
  existing pictures and found no changed pixels. The two new stories add 20
  pictures that have no base.
- `packages/cypher/src/tokens/themes.gen.css`: running every theme emitter
  again changed no tracked file.

## Accepted risks

- No shipped theme uses these fields. The opt-in story sets the properties
  directly, and the emitter test covers a theme file that sets them.
- `cypher` is still before 1.0, so this optional addition ships as a patch, as
  the notes for 0.4.3 did.

## Confidence

The visual check covers ten themes at 1200 pixels wide. It does not cover the
other fourteen themes, narrower pages or Safari.

## Reviewer Guidance

Start with the reset in `packages/cypher/scripts/emit-tokens.mjs`, then the
four variant files. The two new stories need a first approval in Chromatic. No
existing picture should change.
