---
slice: compact-text
branch: feat/compact-text
pr: 0
repository: butshouldwe/cypher
created: '2026-12-27'
kind: feature
files:
  - .changeset/compact-text.md
  - DESIGN.md
  - apps/docs/src/DesignTokens.mdx
  - packages/cypher/DESIGN.md
  - packages/cypher/scripts/check-theme-tokens.mjs
  - packages/cypher/scripts/check-theme-tokens.test.mjs
  - packages/cypher/scripts/emit-design-md.mjs
  - packages/cypher/scripts/lib/theme-token-map.mjs
  - packages/cypher/src/components/ui/text.stories.tsx
  - packages/cypher/src/components/ui/text.test.tsx
  - packages/cypher/src/components/ui/text.variants.ts
  - packages/cypher/src/tokens/a11y-gates.test.ts
  - packages/cypher/src/tokens/themes.gen.css
  - packages/cypher/src/tokens/tokens-contract.test.ts
  - packages/cypher/src/tokens/tokens.gen.ts
  - packages/cypher/themes/architect/tokens.json
  - packages/cypher/themes/argument-transit/tokens.json
  - packages/cypher/themes/audit-planetarium/tokens.json
  - packages/cypher/themes/blood-cathedral/tokens.json
  - packages/cypher/themes/bubblegum/tokens.json
  - packages/cypher/themes/core/tokens.json
  - packages/cypher/themes/creation-engine/tokens.json
  - packages/cypher/themes/crt-rain/tokens.json
  - packages/cypher/themes/cypher/tokens.json
  - packages/cypher/themes/daydream/tokens.json
  - packages/cypher/themes/deco-pixel-engine/tokens.json
  - packages/cypher/themes/field-systems/tokens.json
  - packages/cypher/themes/frequency-cloister/tokens.json
  - packages/cypher/themes/hermes/tokens.json
  - packages/cypher/themes/hud/tokens.json
  - packages/cypher/themes/living-protocol/tokens.json
  - packages/cypher/themes/marble-circuit/tokens.json
  - packages/cypher/themes/masque-of-knives/tokens.json
  - packages/cypher/themes/pearl-protocol/tokens.json
  - packages/cypher/themes/riso-proof/tokens.json
  - packages/cypher/themes/schema.md
  - packages/cypher/themes/single-source/tokens.json
  - packages/cypher/themes/tapestry-of-claims/tokens.json
  - packages/cypher/themes/teaching/tokens.json
  - packages/cypher/themes/tension-press/tokens.json
  - packages/cypher/themes/warchiefs-table/tokens.json
  - packages/tokens/src/themes/architect.tokens.json
  - packages/tokens/src/themes/argument-transit.tokens.json
  - packages/tokens/src/themes/audit-planetarium.tokens.json
  - packages/tokens/src/themes/blood-cathedral.tokens.json
  - packages/tokens/src/themes/bubblegum.tokens.json
  - packages/tokens/src/themes/core.tokens.json
  - packages/tokens/src/themes/creation-engine.tokens.json
  - packages/tokens/src/themes/crt-rain.tokens.json
  - packages/tokens/src/themes/cypher.tokens.json
  - packages/tokens/src/themes/daydream.tokens.json
  - packages/tokens/src/themes/deco-pixel-engine.tokens.json
  - packages/tokens/src/themes/field-systems.tokens.json
  - packages/tokens/src/themes/frequency-cloister.tokens.json
  - packages/tokens/src/themes/hermes.tokens.json
  - packages/tokens/src/themes/hud.tokens.json
  - packages/tokens/src/themes/living-protocol.tokens.json
  - packages/tokens/src/themes/marble-circuit.tokens.json
  - packages/tokens/src/themes/masque-of-knives.tokens.json
  - packages/tokens/src/themes/pearl-protocol.tokens.json
  - packages/tokens/src/themes/riso-proof.tokens.json
  - packages/tokens/src/themes/single-source.tokens.json
  - packages/tokens/src/themes/tapestry-of-claims.tokens.json
  - packages/tokens/src/themes/teaching.tokens.json
  - packages/tokens/src/themes/tension-press.tokens.json
  - packages/tokens/src/themes/warchiefs-table.tokens.json
  - receipts/2026-12-27--compact-text.md
  - receipts/evidence/compact-text/compact.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: compact
    run: 'node --test --test-name-pattern=compact packages/cypher/scripts/check-theme-tokens.test.mjs'
    transcript: receipts/evidence/compact-text/compact.txt
---

## Interpretation

Part of #66 in `butshouldwe/cypher`. Dense prose needs a role between
running text and small annotations. This adds the scale and Text variant,
not the separate migration of existing components.

## Decision

The role keeps the body face, soft ink, weight and tracking. At a 16px root,
16px body gets 14px compact, 17px gets 14.5px and larger bodies get 15px to
15.2px. HUD uses 17px between 16px and 18px. Four themes have no gap:
compact stays at 17px, with the same 1.5 leading as every other compact role.
The DTCG sources drive the theme files, registry and CSS. The root design
reference describes the default theme; the package reference is generated.

## Invariants

- A missing role or an endpoint on a non-flat scale fails the checker.
  A flat scale accepts only the shared size.
  probe: `node --test --test-name-pattern=compact packages/cypher/scripts/check-theme-tokens.test.mjs`
- Every theme emits all four metrics. Compact uses body styling, and the
  composited default ink clears 4.5:1 on both paper and canvas.
  probe: `pnpm -C packages/cypher exec vitest run src/components/ui/text.test.tsx src/tokens/a11y-gates.test.ts src/tokens/tokens-contract.test.ts`

## Verification

- `packages/cypher/scripts/check-theme-tokens.test.mjs`: the old contract
  accepted a missing role. Adding the fields alone still let invalid sizes
  through. All seven compact cases passed with the ordering check.
- `packages/cypher/src/components/ui/text.test.tsx`: before the variant,
  compact rendered only the margin reset. The focused suites passed all
  126 tests. Selected output: `receipts/evidence/compact-text/compact.txt`.
- `packages/cypher/src/tokens/a11y-gates.test.ts`: temporarily substituting
  white at 1% opacity for Core soft ink in the test produced 1.0015:1 on
  canvas and failed. With the emitted colors the minimum was 6.18:1.
- `packages/cypher/src/components/ui/text.stories.tsx`: the Compact story
  showed all ten stable themes and HUD at 375 and 1200 CSS pixels in Chromium
  and WebKit. No horizontal overflow or axe violations in the comparison.
  The Roles and Snapshot stories enumerate the whole scale.

## Accepted risks

- Compact is outside the APCA gate. At these sizes and weights the soft ink
  misses the paper threshold in 22 of 25 themes. Even the strongest allowed
  size and weight cannot meet it in CRT Rain. No APCA baseline entry changes.
- Custom theme definitions and exhaustive variant maps need the new role.
  The changeset describes the migration. Mixed units compare at a 16px root.

## Confidence

The checks cover the default tone on two surfaces, not arbitrary tone or
background overrides. The gallery does not predict how other components
will wrap when they adopt compact.

## Reviewer Guidance

Check the theme contract and the comparison story first. Expect only the
Typography family Snapshot to gain a row via Text Snapshot. Visual approval
belongs to a maintainer.
