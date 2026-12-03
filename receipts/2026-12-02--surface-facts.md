---
slice: surface-facts
pr: 0
repository: butshouldwe/cypher
created: 2026-12-02
files:
  - .changeset/surface-facts-json.md
  - packages/cypher/package.json
  - packages/cypher/scripts/emit-tokens.mjs
  - packages/cypher/scripts/generate-surface-facts.mjs
  - packages/cypher/scripts/lib/theme-emitter-output.mjs
  - packages/cypher/src/surface-facts.test.ts
  - packages/cypher/surface-facts.json
  - packages/cypher/surface-facts.source.json
  - packages/cypher/turbo.json
  - receipts/2026-12-02--surface-facts.md
  - receipts/evidence/surface-facts/fresh.txt
depends_on: []
supersedes: []
gate_config: []
probes:
  - name: regenerated-bytes
    run: cd packages/cypher&&node --run generate:surface-facts -- --stdout|cmp *facts.json
    transcript: receipts/evidence/surface-facts/fresh.txt
---

## Interpretation

The generated facts file gives `butshouldwe/cypher` consumers one source for
package metadata and counts. It does not rewrite the existing public surfaces.
Base: `933b8f672d20db8977723a358dcc84a440459dd3`.

## Decision

The generator takes package identity from the manifest, theme IDs from the
same token-directory enumeration as the CSS emitter, and links and tagline
from the editable source JSON. It sorts object keys and theme IDs; the CSS
emitter retains its original `core`-first order. The docs URL is planned.
The only Storybook MCP endpoint documented in the base repository is local:
`.mcp.json:5`, `AGENTS.md:69`, and `apps/docs/src/AIWorkflow.mdx:14`. The facts
record `http://localhost:6006/mcp` as local, not as a hosted MCP endpoint.

- **59 UI modules:** distinct value re-export paths in `src/index.ts` under
  `components/ui`, excluding variants.
- **157 Storybook titles:** distinct titles with a story in the local index,
  excluding docs-only entries.
- **24 themes:** theme directories with `tokens.json`, as selected by the CSS
  emitter.
- **8 fonts:** WOFF, WOFF2, TTF or OTF paths under `fonts/`; not licenses or font
  families.

The 59 matches the inventory test in `src/tokens/a11y-gates.test.ts` and the
README and AGENTS claims. `scripts/emit-design-md.mjs:81` interpolates the theme
count but literally writes `140 components`. `apps/docs/src/Welcome.mdx:125`
carries the literal `~170 components` estimate from the initial public tree.
Neither 140 nor ~170 is reproduced by the current inventories.

The facts omit a public React export count. Export names, module paths and
renderable React values do not provide a single component identity. Neither
inventory is presented as a total for the entire package. The existing
JavaScript wildcard export is unchanged.

## Invariants

- The committed file matches generation from source with or without build
  outputs. Storybook indexes local sources with telemetry disabled.
  probe: `pnpm -C packages/cypher exec vitest run surface-facts`
- The package has an explicit JSON export. The original wildcard alone resolves
  the subpath to the nonexistent `dist/surface-facts.json.js`.

## Verification

- Base Cypher build, Size Limit and package publish check passed.
- In a clean export of implementation `c8b9e20dfbcf85b53f06f74f6992ea6e910f0643`,
  `packages/cypher/scripts/generate-surface-facts.mjs` regenerated identical bytes
  with installed dependencies and no build outputs. SHA-256 before and after:
  `5c03a31f0b18c3b47b010ed6e48d1745f2fb1fd319142968c5f14088bd15aa04`.
- In that copy, `packages/cypher/src/surface-facts.test.ts` passed, then failed
  with `AssertionError: Run pnpm -C packages/cypher generate:surface-facts`
  after planting `themes.count` 24 to 25. Regeneration restored identical bytes
  and the focused test passed again (exit codes 0, 1, 0).
- `packages/cypher/src/surface-facts.test.ts`: three tests passed. An alias of
  an existing UI module and an orphan under `dist` each left the generated
  bytes unchanged. Adding a distinct UI module to the barrel in the clean
  export changed only `uiModules.count` from 59 to 60, still without a build.
- `packages/cypher/package.json`: `pnpm pack` included `package/surface-facts.json`
  and excluded the source JSON. ESM import with `with { type: 'json' }` from the
  unpacked tarball confirmed the two inventory keys and the approved tagline.
- Root `package.json` gates passed: lint (against the pinned base), format check,
  typecheck, test (13/13 Turbo tasks; 2,414 Cypher tests), and publish check. Size
  Limit passed; the publish report covered the new subpath as JSON.
- `packages/cypher/turbo.json`: the dry-run included the generator, both facts
  files, the Cypher barrel, and Storybook config, manifest and MDX. Neither
  `dist` nor a direct dependency-source glob was needed. No workflow changed.

## Accepted risks

- `packages/cypher/src/surface-facts.test.ts` no longer checks the portal case
  or an increase on aliasing. Both assertions belonged to the removed export
  count. The replacement alias check pins the remaining UI module metric.
- The Storybook metric counts catalog titles, including demos with stories,
  not variants or a guaranteed one-to-one list of exported components.
- Version bumps require regeneration. The source JSON holds the approved
  tagline: “Change the theme, keep the components.” No release or UI changed.

## Confidence

The stale-JSON control tests the byte comparison separately from the inventory.
The source checkout and packed-tarball probes verify independent boundaries:
generation without a build and consumer resolution in the npm package layout.

## Reviewer Guidance

Check the two component count definitions independently. The barrel inventory
dedupes paths; the Storybook inventory dedupes titles. Regenerate after editing
the tagline or version with `pnpm -C packages/cypher generate:surface-facts`.
